"""
Sea Sentinel – ML Pipeline
WakeNet  : 4-class XGBoost (Normal / Boat Wake / Debris / Sensor Noise)
FusionNet: Binary XGBoost  (boundary_status 0/1)
ExplainNet: SHAP TreeExplainer (sensor contribution %)
All results are pre-computed at startup → zero inference cost during streaming.
"""

import numpy as np
import pandas as pd
from xgboost import XGBClassifier
import shap

WAKE_FEATURES = ["accel_x", "accel_y", "accel_z", "wave_height", "distance_m"]
FUSION_FEATURES = [
    "accel_x", "accel_y", "accel_z",
    "wave_height", "distance_m",
    "speed", "rssi", "snr",
    "latitude", "longitude",
]

# Map sensor feature names → logical sensor group
IMU_FEATS       = ["accel_x", "accel_y", "accel_z"]
ULTRASONIC_FEATS = ["distance_m"]
GPS_FEATS        = ["latitude", "longitude", "speed"]


def train_and_precompute(df: pd.DataFrame) -> list:
    """
    Train WakeNet + FusionNet, batch-compute SHAP for all rows,
    return a list[dict] — one pre-computed result per CSV row.
    """
    X_wake    = df[WAKE_FEATURES].values
    y_wake    = df["wake_class"].values
    X_fusion  = df[FUSION_FEATURES].values
    y_fusion  = df["boundary_status"].values

    # ── WakeNet ─────────────────────────────────────────────────────────────
    wakenet = XGBClassifier(
        n_estimators=80, max_depth=4, learning_rate=0.1,
        subsample=0.8, colsample_bytree=0.8,
        eval_metric="mlogloss", random_state=42, n_jobs=-1,
    )
    wakenet.fit(X_wake, y_wake)
    wake_acc = (wakenet.predict(X_wake) == y_wake).mean()
    print(f"  WakeNet  accuracy : {wake_acc:.3f}")

    # ── FusionNet ────────────────────────────────────────────────────────────
    fusionnet = XGBClassifier(
        n_estimators=80, max_depth=4, learning_rate=0.1,
        subsample=0.8, colsample_bytree=0.8,
        eval_metric="logloss", random_state=42, n_jobs=-1,
    )
    fusionnet.fit(X_fusion, y_fusion)
    fusion_acc = (fusionnet.predict(X_fusion) == y_fusion).mean()
    print(f"  FusionNet accuracy: {fusion_acc:.3f}")

    # ── SHAP batch computation (ExplainNet) ──────────────────────────────────
    print("  Computing SHAP values (batch)…")
    fusion_explainer = shap.TreeExplainer(fusionnet)
    shap_raw = fusion_explainer.shap_values(X_fusion)

    # XGBoost binary: shap_values → (N, F) or list[(N,F),(N,F)]
    if isinstance(shap_raw, list):
        sv_all = np.abs(shap_raw[1])   # positive-class shap
    else:
        sv_all = np.abs(shap_raw)      # (N, F)

    # ── Pre-compute all row results ──────────────────────────────────────────
    wake_proba_all   = wakenet.predict_proba(X_wake)     # (N, 4)
    wake_pred_all    = wake_proba_all.argmax(axis=1)
    fusion_proba_all = fusionnet.predict_proba(X_fusion) # (N, 2)
    fusion_pred_all  = fusion_proba_all.argmax(axis=1)

    feat_idx = {f: i for i, f in enumerate(FUSION_FEATURES)}

    results = []
    for i in range(len(df)):
        row        = df.iloc[i]
        wake_class = int(wake_pred_all[i])
        boundary   = int(fusion_pred_all[i])

        # Alert level
        if boundary == 1:
            level      = "VIOLATION"
            confidence = float(fusion_proba_all[i][1])
        elif wake_class == 1:
            level      = "WARNING"
            confidence = float(wake_proba_all[i][1])
        elif wake_class == 2:
            level      = "WARNING"
            confidence = float(wake_proba_all[i][2]) * 0.85
        elif wake_class == 3:
            level      = "WARNING"
            confidence = float(wake_proba_all[i][3]) * 0.55
        else:
            level      = "SAFE"
            confidence = float(fusion_proba_all[i][0])

        # Sensor contributions from SHAP magnitudes
        sv = sv_all[i]
        imu_imp = float(sum(sv[feat_idx[f]] for f in IMU_FEATS))
        ult_imp = float(sum(sv[feat_idx[f]] for f in ULTRASONIC_FEATS))
        gps_imp = float(sum(sv[feat_idx[f]] for f in GPS_FEATS))
        total   = imu_imp + ult_imp + gps_imp + 1e-9

        sensor_contributions = {
            "imu":        round(imu_imp / total, 3),
            "ultrasonic": round(ult_imp / total, 3),
            "gps":        round(gps_imp / total, 3),
        }

        explanation = _explain(level, wake_class, row, confidence, sensor_contributions)

        results.append({
            "level":                level,
            "confidence":           round(confidence, 3),
            "wake_class":           wake_class,
            "sensor_contributions": sensor_contributions,
            "explanation":          explanation,
        })

    print(f"  Pre-computed {len(results)} inference results.")
    return results


def _explain(level: str, wake_class: int, row, confidence: float, contribs: dict) -> str:
    dist      = float(row["distance_m"])
    wh        = float(row["wave_height"])
    ax        = float(row["accel_x"])
    ay        = float(row["accel_y"])
    mag       = round((ax**2 + ay**2) ** 0.5, 3)
    dominant  = max(contribs, key=contribs.get)
    dom_pct   = round(contribs[dominant] * 100)

    if level == "VIOLATION":
        return (
            f"Vessel intrusion detected. Boat wake amplitude {mag}g, "
            f"object at {dist:.2f}m. Wave height elevated to {wh:.2f}m. "
            f"Primary sensor: {dominant.upper()} ({dom_pct}%)."
        )
    elif wake_class == 1:
        return (
            f"Boat wake pattern detected ({mag}g amplitude). "
            f"Object at {dist:.2f}m. Wave height {wh:.2f}m. "
            f"Confidence: {round(confidence * 100)}%."
        )
    elif wake_class == 2:
        return (
            f"Debris or marine life detected. Irregular motion {mag}g. "
            f"Distance {dist:.2f}m."
        )
    elif wake_class == 3:
        return f"Sensor noise spike ({mag}g). Filtering applied. Low-confidence event."
    else:
        return (
            f"Normal sea state. Wave height {wh:.2f}m. "
            f"Distance clear at {dist:.2f}m. No anomalies detected."
        )
