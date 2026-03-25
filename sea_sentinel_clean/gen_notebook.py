"""
gen_notebook.py
Loads the existing sea_sentinel_research.ipynb and appends advanced analysis sections:
  8  â€” Statistical Significance Tests
  9  â€” Spectral / Frequency Analysis
  10 â€” Dimensionality Reduction (PCA + t-SNE)
  11 â€” Multi-Model Comparison & Learning Curves
  12 â€” Ablation Study
  13 â€” Threshold Optimisation & Calibration
  14 â€” GPS Trajectory Visualisation
  15 â€” Signal Quality & Power Analysis
  16 â€” Per-Sample SHAP Waterfall Gallery
Run:  python gen_notebook.py
"""

import json, copy, pathlib

NB_PATH  = pathlib.Path("sea_sentinel_research.ipynb")
OUT_PATH = pathlib.Path("sea_sentinel_research.ipynb")   # overwrite in-place

# â”€â”€ helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
def md(src: str):
    return {"cell_type": "markdown", "metadata": {}, "source": [src]}

def code(src: str):
    lines = [l + "\n" for l in src.split("\n")]
    lines[-1] = lines[-1].rstrip("\n")   # no trailing newline on last line
    return {"cell_type": "code", "execution_count": None,
            "metadata": {}, "outputs": [], "source": lines}

# â”€â”€ load existing notebook â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
nb = json.loads(NB_PATH.read_text(encoding="utf-8"))
cells = nb["cells"]

# â”€â”€ Section 8 â€” Statistical Significance Tests â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
cells.append(md("""---
## Section 8 â€” Statistical Significance Tests
Verify that sensor differences between Normal and Violation classes are statistically meaningful."""))

cells.append(code("""\
from scipy import stats
import pandas as pd, numpy as np

sensors = ['accel_x', 'accel_y', 'accel_z', 'wave_height', 'distance_m', 'speed', 'rssi', 'snr']
normal    = df[df['boundary_status'] == 0]
violation = df[df['boundary_status'] == 1]

rows = []
for s in sensors:
    t, p_t  = stats.ttest_ind(normal[s], violation[s], equal_var=False)
    stat, p_mw = stats.mannwhitneyu(normal[s], violation[s], alternative='two-sided')
    cohend = (violation[s].mean() - normal[s].mean()) / np.sqrt(
        (normal[s].std()**2 + violation[s].std()**2) / 2)
    rows.append({'Sensor': s,
                 'Normal Î¼': round(normal[s].mean(), 3),
                 'Violation Î¼': round(violation[s].mean(), 3),
                 't-stat': round(t, 3), 'p (Welch)': round(p_t, 5),
                 'p (Mann-W)': round(p_mw, 5),
                 "Cohen's d": round(cohend, 3),
                 'Significant': 'âœ“' if p_t < 0.05 else 'âœ—'})

stat_df = pd.DataFrame(rows).set_index('Sensor')
print(stat_df.to_string())
stat_df"""))

cells.append(code("""\
fig, axes = plt.subplots(2, 4, figsize=(16, 7))
fig.suptitle('Sensor Distributions â€” Normal vs Violation (with KDE)', fontsize=12, fontweight='bold')
axes = axes.flatten()
for ax, s in zip(axes, sensors):
    n_data = normal[s];    v_data = violation[s]
    ax.hist(n_data, bins=30, alpha=0.5, color=COLORS['SAFE'],      density=True, label='Normal')
    ax.hist(v_data, bins=30, alpha=0.5, color=COLORS['VIOLATION'], density=True, label='Violation')
    # KDE
    for data, col in [(n_data, COLORS['SAFE']), (v_data, COLORS['VIOLATION'])]:
        kde_x = np.linspace(data.min(), data.max(), 200)
        kde   = stats.gaussian_kde(data)
        ax.plot(kde_x, kde(kde_x), color=col, lw=1.5)
    ax.set_title(s, fontsize=9, color='#94a3b8')
    ax.legend(fontsize=7)
    ax.grid(True, alpha=0.25)
plt.tight_layout()
plt.savefig('fig_stat_distributions.png', dpi=150, bbox_inches='tight')
plt.show()"""))

# â”€â”€ Section 9 â€” Spectral Analysis â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
cells.append(md("""---
## Section 9 â€” Spectral / Frequency Analysis
FFT of IMU signals to identify boat-wake frequency band (0.12â€“0.20 Hz)."""))

cells.append(code("""\
from scipy.fft import fft, fftfreq
from scipy.signal import welch

# Sampling: 1 sample/minute â†’ fs = 1/60 Hz
fs = 1 / 60.0    # Hz

fig, axes = plt.subplots(2, 2, figsize=(14, 8))
fig.suptitle('Frequency Analysis â€” IMU Channels (FFT + Welch PSD)', fontsize=12, fontweight='bold')

for idx, (label, mask) in enumerate(
        [('Normal', df['boundary_status']==0), ('Violation', df['boundary_status']==1)]):
    for ci, chan in enumerate(['accel_x', 'accel_y']):
        seg = df.loc[mask, chan].values
        ax  = axes[idx][ci]
        # Welch PSD
        f_w, psd = welch(seg, fs=fs, nperseg=min(64, len(seg)//2))
        ax.semilogy(f_w * 1000, psd,
                    color=COLORS['VIOLATION'] if label == 'Violation' else COLORS['SAFE'], lw=1.5)
        ax.axvspan(0.12*1000, 0.20*1000, color=COLORS['WARNING'], alpha=0.2,
                   label='Boat wake band')
        ax.set_title(f'{label} â€” {chan}  (Welch PSD)', color='#94a3b8', fontsize=10)
        ax.set_xlabel('Frequency (mHz)')
        ax.set_ylabel('PSD')
        ax.legend(fontsize=8)
        ax.grid(True, alpha=0.3)
plt.tight_layout()
plt.savefig('fig_spectral.png', dpi=150, bbox_inches='tight')
plt.show()"""))

cells.append(code("""\
# Band energy ratio: power inside boat-wake band vs total
def band_energy_ratio(signal, fs, f_low=0.12, f_high=0.20):
    f_w, psd = welch(signal, fs=fs, nperseg=min(64, len(signal)//2))
    band = (f_w >= f_low) & (f_w <= f_high)
    return psd[band].sum() / psd.sum() if psd.sum() > 0 else 0

for chan in ['accel_x', 'accel_y']:
    r_norm = band_energy_ratio(df.loc[df['boundary_status']==0, chan].values, fs)
    r_viol = band_energy_ratio(df.loc[df['boundary_status']==1, chan].values, fs)
    print(f'{chan}: Normal band-energy={r_norm:.4f}  Violation band-energy={r_viol:.4f}  '
          f'Ratio={r_viol/r_norm:.2f}x')"""))

# â”€â”€ Section 10 â€” Dimensionality Reduction â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
cells.append(md("""---
## Section 10 â€” Dimensionality Reduction (PCA + t-SNE)
Visualise the separability of Normal vs Violation and the 4 wake classes in 2D."""))

cells.append(code("""\
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA
from sklearn.manifold import TSNE

scaler = StandardScaler()
X_scaled = scaler.fit_transform(df[FUSION_FEATURES])

# PCA
pca = PCA(n_components=2)
X_pca = pca.fit_transform(X_scaled)
print(f'PCA explained variance: {pca.explained_variance_ratio_.cumsum()[1]*100:.1f}% in 2 components')

# t-SNE (subsample for speed)
np.random.seed(42)
idx_s = np.random.choice(len(X_scaled), size=min(600, len(X_scaled)), replace=False)
tsne  = TSNE(n_components=2, perplexity=40, random_state=42, max_iter=500)
X_tsne = tsne.fit_transform(X_scaled[idx_s])"""))

cells.append(code("""\
fig, axes = plt.subplots(2, 2, figsize=(14, 10))
fig.suptitle('Dimensionality Reduction â€” Sensor Feature Space', fontsize=12, fontweight='bold')

# PCA â€” boundary_status
c_pca_bs = [COLORS['VIOLATION'] if v else COLORS['SAFE'] for v in df['boundary_status'].values]
axes[0,0].scatter(X_pca[:,0], X_pca[:,1], c=c_pca_bs, s=4, alpha=0.6)
axes[0,0].set_title('PCA â€” Boundary Status (Normal/Violation)', color='#94a3b8')
axes[0,0].set_xlabel(f'PC1 ({pca.explained_variance_ratio_[0]*100:.1f}%)')
axes[0,0].set_ylabel(f'PC2 ({pca.explained_variance_ratio_[1]*100:.1f}%)')

# PCA â€” wake_class
c_pca_wc = [WAKE_COLORS[int(v)] for v in df['wake_class'].values]
axes[0,1].scatter(X_pca[:,0], X_pca[:,1], c=c_pca_wc, s=4, alpha=0.6)
axes[0,1].set_title('PCA â€” Wake Class (4-class)', color='#94a3b8')
axes[0,1].set_xlabel(f'PC1 ({pca.explained_variance_ratio_[0]*100:.1f}%)')

# t-SNE â€” boundary_status
c_ts_bs = [COLORS['VIOLATION'] if v else COLORS['SAFE'] for v in df['boundary_status'].values[idx_s]]
axes[1,0].scatter(X_tsne[:,0], X_tsne[:,1], c=c_ts_bs, s=5, alpha=0.7)
axes[1,0].set_title('t-SNE â€” Boundary Status', color='#94a3b8')

# t-SNE â€” wake_class
c_ts_wc = [WAKE_COLORS[int(v)] for v in df['wake_class'].values[idx_s]]
axes[1,1].scatter(X_tsne[:,0], X_tsne[:,1], c=c_ts_wc, s=5, alpha=0.7)
axes[1,1].set_title('t-SNE â€” Wake Class', color='#94a3b8')

for ax in axes.flatten():
    ax.grid(True, alpha=0.2)
plt.tight_layout()
plt.savefig('fig_dimreduce.png', dpi=150, bbox_inches='tight')
plt.show()"""))

# â”€â”€ Section 11 â€” Multi-Model Comparison & Learning Curves â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
cells.append(md("""---
## Section 11 â€” Multi-Model Comparison & Learning Curves
Compare XGBoost against Random Forest, Logistic Regression, and a shallow MLP."""))

cells.append(code("""\
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.neural_network import MLPClassifier
from sklearn.metrics import roc_auc_score
import time

models = {
    'XGBoost (FusionNet)': fusionnet,
    'Random Forest':        RandomForestClassifier(n_estimators=80, random_state=42, n_jobs=-1),
    'Logistic Regression':  LogisticRegression(max_iter=1000, random_state=42),
    'MLP (2Ã—64)':           MLPClassifier(hidden_layer_sizes=(64,64), max_iter=300,
                                           random_state=42, early_stopping=True),
}

results = []
for name, m in models.items():
    t0 = time.time()
    if name != 'XGBoost (FusionNet)':
        m.fit(X_train_f, y_train_f)
    elapsed = time.time() - t0
    yp  = m.predict(X_test_f)
    ypr = m.predict_proba(X_test_f)[:,1]
    from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score
    results.append({
        'Model': name,
        'Accuracy': round(accuracy_score(y_test_f, yp), 4),
        'ROC-AUC':  round(roc_auc_score(y_test_f, ypr), 4),
        'F1':       round(f1_score(y_test_f, yp), 4),
        'Precision':round(precision_score(y_test_f, yp), 4),
        'Recall':   round(recall_score(y_test_f, yp), 4),
        'Train time (s)': round(elapsed, 2),
    })

cmp_df = pd.DataFrame(results).set_index('Model')
print(cmp_df.to_string())
cmp_df"""))

cells.append(code("""\
fig, axes = plt.subplots(1, 2, figsize=(14, 5))
fig.suptitle('Multi-Model Comparison', fontsize=12, fontweight='bold')

metrics = ['Accuracy', 'ROC-AUC', 'F1', 'Precision', 'Recall']
x = np.arange(len(metrics)); width = 0.2
model_colors = ['#22c55e', '#38bdf8', '#a78bfa', '#fb923c']

for i, (name, row) in enumerate(cmp_df.iterrows()):
    axes[0].bar(x + i*width, [row[m] for m in metrics],
                width, label=name[:20], color=model_colors[i], alpha=0.85, edgecolor='white', lw=0.4)

axes[0].set_xticks(x + width*1.5); axes[0].set_xticklabels(metrics, rotation=10)
axes[0].set_ylim(0.7, 1.01); axes[0].legend(fontsize=8)
axes[0].set_title('Classification Metrics', color='#94a3b8')
axes[0].grid(True, alpha=0.3, axis='y')

# ROC overlay
for i, (name, m) in enumerate(models.items()):
    ypr = m.predict_proba(X_test_f)[:,1]
    fpr_, tpr_, _ = roc_curve(y_test_f, ypr)
    auc_ = roc_auc_score(y_test_f, ypr)
    axes[1].plot(fpr_, tpr_, lw=2, color=model_colors[i], label=f'{name[:18]} ({auc_:.3f})')
axes[1].plot([0,1],[0,1],'k--',lw=1)
axes[1].set_xlabel('FPR'); axes[1].set_ylabel('TPR')
axes[1].set_title('ROC Curves â€” All Models', color='#94a3b8')
axes[1].legend(fontsize=8); axes[1].grid(True, alpha=0.3)

plt.tight_layout()
plt.savefig('fig_model_comparison.png', dpi=150, bbox_inches='tight')
plt.show()"""))

cells.append(code("""\
from sklearn.model_selection import learning_curve

fig, axes = plt.subplots(1, 2, figsize=(13, 5))
fig.suptitle('Learning Curves â€” XGBoost FusionNet vs Random Forest', fontsize=12, fontweight='bold')

for ax, (name, m, col) in zip(axes, [
        ('XGBoost (FusionNet)', fusionnet, COLORS['SAFE']),
        ('Random Forest',       models['Random Forest'], COLORS['IMU'])]):
    train_sizes, train_scores, val_scores = learning_curve(
        m, X_fusion, y_fusion, cv=5, scoring='roc_auc',
        train_sizes=np.linspace(0.1, 1.0, 8), n_jobs=-1)
    ax.plot(train_sizes, train_scores.mean(1), 'o-', color=col,      label='Train AUC', lw=2)
    ax.plot(train_sizes, val_scores.mean(1),   's--', color=COLORS['WARNING'], label='Val AUC',   lw=2)
    ax.fill_between(train_sizes,
                    train_scores.mean(1)-train_scores.std(1),
                    train_scores.mean(1)+train_scores.std(1), alpha=0.15, color=col)
    ax.fill_between(train_sizes,
                    val_scores.mean(1)-val_scores.std(1),
                    val_scores.mean(1)+val_scores.std(1), alpha=0.15, color=COLORS['WARNING'])
    ax.set_xlabel('Training Samples'); ax.set_ylabel('ROC-AUC')
    ax.set_title(name, color='#94a3b8'); ax.legend(); ax.grid(True, alpha=0.3)
plt.tight_layout()
plt.savefig('fig_learning_curves.png', dpi=150, bbox_inches='tight')
plt.show()"""))

# â”€â”€ Section 12 â€” Ablation Study â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
cells.append(md("""---
## Section 12 â€” Ablation Study
Measure the AUC drop when each sensor modality is removed from FusionNet."""))

cells.append(code("""\
sensor_groups = {
    'Full (all sensors)': FUSION_FEATURES,
    'âˆ’ IMU (drop accel)': [f for f in FUSION_FEATURES if 'accel' not in f],
    'âˆ’ Ultrasonic':       [f for f in FUSION_FEATURES if f != 'distance_m'],
    'âˆ’ GPS (lat/lon/spd)':[f for f in FUSION_FEATURES if f not in ('latitude','longitude','speed')],
    'âˆ’ LoRa (rssi/snr)':  [f for f in FUSION_FEATURES if f not in ('rssi','snr')],
    'IMU only':           ['accel_x','accel_y','accel_z'],
    'Ultrasonic only':    ['distance_m'],
}

ablation_rows = []
for label, feats in sensor_groups.items():
    Xa = df[feats]; ya = df['boundary_status']
    Xtr, Xte, ytr, yte = train_test_split(Xa, ya, test_size=0.2, random_state=42, stratify=ya)
    m = XGBClassifier(n_estimators=80, max_depth=4, learning_rate=0.1,
                      subsample=0.8, colsample_bytree=0.8, random_state=42,
                      n_jobs=-1, eval_metric='logloss',
                      scale_pos_weight=(ya==0).sum()/(ya==1).sum())
    m.fit(Xtr, ytr)
    auc = roc_auc_score(yte, m.predict_proba(Xte)[:,1])
    ablation_rows.append({'Configuration': label, 'ROC-AUC': round(auc, 4),
                          'Features': len(feats)})

abl_df = pd.DataFrame(ablation_rows)
print(abl_df.to_string(index=False))
abl_df"""))

cells.append(code("""\
full_auc = abl_df.loc[abl_df['Configuration']=='Full (all sensors)', 'ROC-AUC'].values[0]
abl_df['Î”AUCfull'] = (abl_df['ROC-AUC'] - full_auc).round(4)

colors_abl = [COLORS['SAFE'] if r >= full_auc else COLORS['VIOLATION']
              for r in abl_df['ROC-AUC']]

fig, ax = plt.subplots(figsize=(11, 5))
bars = ax.barh(abl_df['Configuration'], abl_df['ROC-AUC'],
               color=colors_abl, edgecolor='white', lw=0.5)
ax.axvline(full_auc, color='white', lw=1.2, linestyle='--', label=f'Full AUC = {full_auc}')
for bar, auc in zip(bars, abl_df['ROC-AUC']):
    ax.text(auc + 0.001, bar.get_y() + bar.get_height()/2,
            f'{auc:.4f}', va='center', fontsize=9)
ax.set_xlabel('ROC-AUC')
ax.set_title('Ablation Study â€” Impact of Removing Sensor Modalities', fontsize=12, fontweight='bold')
ax.set_xlim(0.5, 1.02)
ax.legend(); ax.grid(True, alpha=0.3, axis='x')
plt.tight_layout()
plt.savefig('fig_ablation.png', dpi=150, bbox_inches='tight')
plt.show()"""))

# â”€â”€ Section 13 â€” Threshold Optimisation & Calibration â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
cells.append(md("""---
## Section 13 â€” Threshold Optimisation & Calibration
Find the optimal decision threshold to minimise false alarms while preserving recall."""))

cells.append(code("""\
from sklearn.calibration import calibration_curve, CalibratedClassifierCV

# Threshold sweep
thresholds = np.arange(0.05, 0.96, 0.01)
results_th = []
for th in thresholds:
    yp_th = (y_prob_f >= th).astype(int)
    tn_, fp_, fn_, tp_ = confusion_matrix(y_test_f, yp_th).ravel()
    results_th.append({
        'threshold': th,
        'precision': tp_/(tp_+fp_) if (tp_+fp_)>0 else 0,
        'recall':    tp_/(tp_+fn_) if (tp_+fn_)>0 else 0,
        'f1':        (2*tp_/(2*tp_+fp_+fn_)) if (2*tp_+fp_+fn_)>0 else 0,
        'far':       fp_/(fp_+tn_) if (fp_+tn_)>0 else 0,
    })

th_df = pd.DataFrame(results_th)
best_f1_row = th_df.loc[th_df['f1'].idxmax()]
best_far_row = th_df.loc[(th_df['far'] <= 0.05) & (th_df['recall'] > 0)].iloc[-1] \
               if len(th_df[th_df['far'] <= 0.05]) > 0 else best_f1_row

print(f"Best F1 threshold  : {best_f1_row['threshold']:.2f}  "
      f"(P={best_f1_row['precision']:.3f}, R={best_f1_row['recall']:.3f}, F1={best_f1_row['f1']:.3f})")
print(f"Best FARâ‰¤5% thresh : {best_far_row['threshold']:.2f}  "
      f"(P={best_far_row['precision']:.3f}, R={best_far_row['recall']:.3f}, FAR={best_far_row['far']:.3f})")"""))

cells.append(code("""\
fig, axes = plt.subplots(1, 2, figsize=(14, 5))
fig.suptitle('Threshold Optimisation & Probability Calibration', fontsize=12, fontweight='bold')

# Threshold curves
for metric, col in [('precision', COLORS['IMU']), ('recall', COLORS['SAFE']),
                     ('f1', COLORS['WARNING']), ('far', COLORS['VIOLATION'])]:
    axes[0].plot(th_df['threshold'], th_df[metric], lw=1.5, label=metric.upper(), color=col)
axes[0].axvline(best_f1_row['threshold'], color='white', lw=1, linestyle='--',
                label=f'Best F1 @ {best_f1_row["threshold"]:.2f}')
axes[0].axhline(0.05, color=COLORS['VIOLATION'], lw=0.8, linestyle=':', label='FAR=5% line')
axes[0].set_xlabel('Decision Threshold'); axes[0].set_ylabel('Score')
axes[0].set_title('Precision / Recall / F1 / FAR vs Threshold', color='#94a3b8')
axes[0].legend(fontsize=8); axes[0].grid(True, alpha=0.3)

# Calibration curve
frac_pos, mean_pred = calibration_curve(y_test_f, y_prob_f, n_bins=10)
axes[1].plot(mean_pred, frac_pos, 's-', color=COLORS['SAFE'], lw=2, label='XGBoost FusionNet')
axes[1].plot([0,1],[0,1],'k--', lw=1, label='Perfectly calibrated')
axes[1].set_xlabel('Mean Predicted Probability')
axes[1].set_ylabel('Fraction of Positives')
axes[1].set_title('Reliability Diagram (Calibration Curve)', color='#94a3b8')
axes[1].legend(); axes[1].grid(True, alpha=0.3)

plt.tight_layout()
plt.savefig('fig_threshold_calib.png', dpi=150, bbox_inches='tight')
plt.show()"""))

# â”€â”€ Section 14 â€” GPS Trajectory Visualisation â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
cells.append(md("""---
## Section 14 â€” GPS Trajectory Visualisation
Scatter-plot the GPS coordinates coloured by boundary status and violation probability."""))

cells.append(code("""\
# Compute violation probability for all rows
X_all = df[FUSION_FEATURES]
df['viol_prob'] = fusionnet.predict_proba(X_all)[:,1]

fig, axes = plt.subplots(1, 2, figsize=(14, 6))
fig.suptitle('GPS Trajectory â€” Sea Sentinel Buoy Coverage Area', fontsize=12, fontweight='bold')

# By class
scatter_c = [COLORS['VIOLATION'] if v else COLORS['SAFE'] for v in df['boundary_status']]
axes[0].scatter(df['longitude'], df['latitude'], c=scatter_c, s=6, alpha=0.7)
axes[0].set_xlabel('Longitude'); axes[0].set_ylabel('Latitude')
axes[0].set_title('GPS Track â€” Normal (green) / Violation (red)', color='#94a3b8')
axes[0].grid(True, alpha=0.3)

# By violation probability (heatmap)
sc = axes[1].scatter(df['longitude'], df['latitude'], c=df['viol_prob'],
                     cmap='RdYlGn_r', s=6, alpha=0.8, vmin=0, vmax=1)
plt.colorbar(sc, ax=axes[1], label='Violation Probability')
axes[1].set_xlabel('Longitude'); axes[1].set_ylabel('Latitude')
axes[1].set_title('GPS Track â€” Violation Probability Heatmap', color='#94a3b8')
axes[1].grid(True, alpha=0.3)

plt.tight_layout()
plt.savefig('fig_gps_trajectory.png', dpi=150, bbox_inches='tight')
plt.show()"""))

cells.append(code("""\
# Speed vs heading scatter coloured by class
fig, axes = plt.subplots(1, 2, figsize=(13, 5))
fig.suptitle('Vessel Motion Analysis', fontsize=12, fontweight='bold')

for ax, (title, x, y) in zip(axes, [
        ('Speed vs Wave Height', 'speed', 'wave_height'),
        ('Speed vs Distance', 'speed', 'distance_m')]):
    ax.scatter(df.loc[df['boundary_status']==0, x],
               df.loc[df['boundary_status']==0, y],
               c=COLORS['SAFE'], s=5, alpha=0.5, label='Normal')
    ax.scatter(df.loc[df['boundary_status']==1, x],
               df.loc[df['boundary_status']==1, y],
               c=COLORS['VIOLATION'], s=5, alpha=0.7, label='Violation')
    ax.set_xlabel(x); ax.set_ylabel(y)
    ax.set_title(title, color='#94a3b8')
    ax.legend(fontsize=8); ax.grid(True, alpha=0.3)
plt.tight_layout()
plt.savefig('fig_motion_analysis.png', dpi=150, bbox_inches='tight')
plt.show()"""))

# â”€â”€ Section 15 â€” Signal Quality & Power Analysis â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
cells.append(md("""---
## Section 15 â€” Signal Quality & Power / Battery Analysis
LoRa link budget, solar harvesting patterns, and battery state analysis."""))

cells.append(code("""\
fig, axes = plt.subplots(2, 2, figsize=(14, 9))
fig.suptitle('Signal Quality & Power System Analysis', fontsize=12, fontweight='bold')
t = np.arange(len(df))

# RSSI & SNR over time
axes[0,0].plot(t, df['rssi'], color=COLORS['IMU'], lw=0.8, label='RSSI (dBm)')
axes[0,0].set_ylabel('RSSI (dBm)', color=COLORS['IMU'])
ax2 = axes[0,0].twinx()
ax2.plot(t, df['snr'], color=COLORS['WARNING'], lw=0.8, alpha=0.8, label='SNR (dB)')
ax2.set_ylabel('SNR (dB)', color=COLORS['WARNING'])
axes[0,0].set_title('LoRa Link Quality over Time', color='#94a3b8')
axes[0,0].grid(True, alpha=0.3)

# Battery + Solar
axes[0,1].fill_between(t, df['battery_pct'], color=COLORS['WARNING'], alpha=0.35, label='Battery %')
axes[0,1].plot(t, df['battery_pct'], color=COLORS['WARNING'], lw=1)
ax3 = axes[0,1].twinx()
ax3.fill_between(t, df['solar_w'], color='#fde68a', alpha=0.4, label='Solar W')
ax3.plot(t, df['solar_w'], color='#fde68a', lw=0.8)
ax3.set_ylabel('Solar Power (W)', color='#fde68a')
axes[0,1].set_ylabel('Battery (%)', color=COLORS['WARNING'])
axes[0,1].set_title('Battery State & Solar Harvesting', color='#94a3b8')
axes[0,1].grid(True, alpha=0.3)

# RSSI distribution by class
axes[1,0].hist(df.loc[df['boundary_status']==0,'rssi'], bins=30, alpha=0.6,
               color=COLORS['SAFE'], label='Normal', density=True)
axes[1,0].hist(df.loc[df['boundary_status']==1,'rssi'], bins=30, alpha=0.6,
               color=COLORS['VIOLATION'], label='Violation', density=True)
axes[1,0].set_xlabel('RSSI (dBm)'); axes[1,0].set_ylabel('Density')
axes[1,0].set_title('RSSI Distribution by Class', color='#94a3b8')
axes[1,0].legend(); axes[1,0].grid(True, alpha=0.3)

# Solar vs Battery scatter
sc = axes[1,1].scatter(df['solar_w'], df['battery_pct'], c=df['viol_prob'],
                       cmap='RdYlGn_r', s=5, alpha=0.7)
plt.colorbar(sc, ax=axes[1,1], label='Violation Prob')
axes[1,1].set_xlabel('Solar Power (W)'); axes[1,1].set_ylabel('Battery (%)')
axes[1,1].set_title('Solar Generation vs Battery State', color='#94a3b8')
axes[1,1].grid(True, alpha=0.3)

plt.tight_layout()
plt.savefig('fig_power_signal.png', dpi=150, bbox_inches='tight')
plt.show()

print(f"Battery stats:  min={df['battery_pct'].min():.1f}%  "
      f"max={df['battery_pct'].max():.1f}%  mean={df['battery_pct'].mean():.1f}%")
print(f"Solar stats:    min={df['solar_w'].min():.2f}W  "
      f"max={df['solar_w'].max():.2f}W  mean={df['solar_w'].mean():.2f}W")
print(f"RSSI mean:      Normal={df.loc[df['boundary_status']==0,'rssi'].mean():.1f} dBm  "
      f"Violation={df.loc[df['boundary_status']==1,'rssi'].mean():.1f} dBm")"""))

# â”€â”€ Section 16 â€” SHAP Waterfall Gallery â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
cells.append(md("""---
## Section 16 â€” SHAP Waterfall Gallery
Per-sample explanations for the first 3 violation and 3 normal events in the test set."""))

cells.append(code("""\
import matplotlib.pyplot as plt

viol_idx = np.where(y_test_f.values == 1)[0][:3]
norm_idx  = np.where(y_test_f.values == 0)[0][:3]

base_val = (explainer.expected_value if not isinstance(explainer.expected_value, list)
            else explainer.expected_value[1])

for group_name, indices in [('VIOLATION', viol_idx), ('NORMAL', norm_idx)]:
    fig, axes = plt.subplots(1, 3, figsize=(18, 4))
    fig.suptitle(f'SHAP Waterfall â€” {group_name} samples', fontsize=12, fontweight='bold')
    for k, (ax, idx) in enumerate(zip(axes, indices)):
        exp = shap.Explanation(
            values=sv[idx], base_values=base_val,
            data=X_test_f.iloc[idx], feature_names=FUSION_FEATURES)
        plt.sca(ax)
        shap.plots.waterfall(exp, show=False, max_display=8)
        ax.set_title(f'Sample {idx}  |  True={y_test_f.values[idx]}  '
                     f'Pred_prob={y_prob_f[idx]:.3f}', fontsize=8, color='#94a3b8')
    plt.tight_layout()
    plt.savefig(f'fig_shap_{group_name.lower()}.png', dpi=120, bbox_inches='tight')
    plt.show()"""))

# â”€â”€ Final summary cell â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
cells.append(md("""---
## Summary â€” All Figures Generated
| Figure | Description |
|--------|-------------|
| fig_class_distribution | Target class balance |
| fig_timeline | Full 1000-min sensor timeline |
| fig_correlation | Sensor correlation heatmap |
| fig_sensor_distributions | Normal vs Violation histograms |
| fig_wake_event | First violation event zoom |
| fig_wakenet_results | WakeNet confusion matrix + importance |
| fig_fusionnet_results | FusionNet ROC + PR curves |
| fig_shap_global | SHAP global bar chart |
| fig_shap_beeswarm | SHAP beeswarm direction plot |
| fig_sensor_attribution | ExplainNet sensor pie chart |
| fig_radar | Performance radar chart |
| fig_cost_comparison | Cost vs prior work |
| fig_stat_distributions | KDE distributions (S8) |
| fig_spectral | FFT / Welch PSD (S9) |
| fig_dimreduce | PCA + t-SNE (S10) |
| fig_model_comparison | Multi-model bar + ROC (S11) |
| fig_learning_curves | Learning curves (S11) |
| fig_ablation | Ablation study (S12) |
| fig_threshold_calib | Threshold + calibration (S13) |
| fig_gps_trajectory | GPS heatmap (S14) |
| fig_motion_analysis | Speed scatter (S14) |
| fig_power_signal | Battery + solar (S15) |
| fig_shap_violation | SHAP waterfall â€” violations (S16) |
| fig_shap_normal | SHAP waterfall â€” normals (S16) |
"""))

# â”€â”€ write output â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
nb["cells"] = cells
OUT_PATH.write_text(json.dumps(nb, indent=1, ensure_ascii=False), encoding="utf-8")
print(f"[OK] Notebook written -> {OUT_PATH.resolve()}")
print(f"  Total cells: {len(cells)}")

