"""
Sea Sentinel – FastAPI Backend
- Trains WakeNet + FusionNet at startup on buoy_enhanced_dataset.csv
- Pre-computes SHAP explanations for all 1000 rows
- Streams one row/second to all connected WebSocket clients
- WebSocket endpoint: ws://localhost:8080/ws
"""

import asyncio
import json
import os

import pandas as pd
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
from contextlib import asynccontextmanager

from models import train_and_precompute

# ── Shared state ─────────────────────────────────────────────────────────────
_df: pd.DataFrame | None = None
_results: list | None = None
_clients: set[WebSocket] = set()


# ── Startup / shutdown ────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    global _df, _results

    csv_path = os.path.join(os.path.dirname(__file__), "..", "buoy_enhanced_dataset.csv")
    if not os.path.exists(csv_path):
        raise FileNotFoundError(
            f"Dataset not found at {csv_path}\n"
            "Run the dataset generation script first."
        )

    print(f"[startup] Loading dataset: {csv_path}")
    _df = pd.read_csv(csv_path)
    print(f"[startup] {len(_df)} rows loaded. Training models…")

    _results = train_and_precompute(_df)
    print("[startup] Ready. Streaming will begin when a client connects.")

    asyncio.create_task(_stream_loop())
    yield
    _clients.clear()


# ── App ───────────────────────────────────────────────────────────────────────
app = FastAPI(title="Sea Sentinel Backend", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "rows":    len(_df) if _df is not None else 0,
        "clients": len(_clients),
    }


@app.websocket("/ws")
async def ws_endpoint(websocket: WebSocket):
    await websocket.accept()
    _clients.add(websocket)
    print(f"[ws] Client connected — total: {len(_clients)}")
    try:
        while True:
            await websocket.receive_text()   # keep-alive; client may send pings
    except WebSocketDisconnect:
        _clients.discard(websocket)
        print(f"[ws] Client disconnected — total: {len(_clients)}")


# ── Streaming loop ────────────────────────────────────────────────────────────
async def _stream_loop():
    """Broadcast one dataset row per second, cycling through all 1000 rows."""
    global _clients, _df, _results
    idx = 0
    while True:
        if _clients and _df is not None and _results is not None:
            row    = _df.iloc[idx % len(_df)]
            result = _results[idx % len(_df)]

            msg = _build_message(row, result)
            payload = json.dumps(msg)

            dead = set()
            for client in list(_clients):
                try:
                    await client.send_text(payload)
                except Exception:
                    dead.add(client)
            _clients -= dead

        idx += 1
        await asyncio.sleep(1)


def _build_message(row: "pd.Series", result: dict) -> dict:
    return {
        "type":      "sensor_update",
        "buoy_id":   "BUOY_001",
        "timestamp": str(row["timestamp"]),
        "gps": {
            "lat":   round(float(row["latitude"]),  6),
            "lon":   round(float(row["longitude"]), 6),
            "speed": round(float(row["speed"]),     3),
        },
        "imu": {
            "acc_x": round(float(row["accel_x"]), 4),
            "acc_y": round(float(row["accel_y"]), 4),
            "acc_z": round(float(row["accel_z"]), 4),
            "gyr_x": 0.0,
            "gyr_y": 0.0,
            "gyr_z": 0.0,
        },
        "ultrasonic": {
            "distance": round(float(row["distance_m"]), 3),
        },
        "battery":              round(float(row["battery_pct"]), 1),
        "rssi":                 int(row["rssi"]),
        "level":                result["level"],
        "confidence":           result["confidence"],
        "sensor_contributions": result["sensor_contributions"],
        "explanation":          result["explanation"],
    }


if __name__ == "__main__":
    uvicorn.run("app:app", host="0.0.0.0", port=8080, reload=False)
