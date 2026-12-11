"""
FARMPILOT · AIRBOTS — Backend Server (FastAPI + WebSocket + LoRa 865 MHz Gateway)
Run in VS Code terminal:
    uvicorn server:app --reload --host 0.0.0.0 --port 8000
"""

from datetime import datetime
from typing import Dict, List, Optional
import asyncio
import json

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

try:
    import serial  # pyserial for Ebyte E22-900T30D / SX1262 LoRa UART module
except ImportError:
    serial = None

app = FastAPI(
    title="FARMPILOT · AIRBOTS Agro-OS API",
    version="1.0.0",
    description="Backend telemetry, 7-step field workflow, and LoRa 865 MHz gateway",
)

# Allow React frontend (Vite default port 5173) to call backend APIs
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# LoRa 865.5 MHz (IN865 License-Free Band) Hardware Gateway Bridge
# ---------------------------------------------------------------------------
LORA_PORT = "COM3"  # Change to "/dev/ttyUSB0" on Linux / Raspberry Pi
LORA_BAUD = 9600
lora_serial = None

if serial is not None:
    try:
        lora_serial = serial.Serial(LORA_PORT, LORA_BAUD, timeout=0.5)
    except Exception:
        lora_serial = None


def dispatch_lora_packet(command_code: str, payload: dict) -> dict:
    """Sends compact JSON packet over 865.5 MHz LoRa UART (or simulates if unplugged)."""
    packet = {
        "freq_mhz": 865.5,
        "cmd": command_code,
        "data": payload,
        "ts": datetime.now().strftime("%H:%M:%S"),
    }
    raw_line = json.dumps(packet, separators=(",", ":")) + "\n"
    if lora_serial and lora_serial.is_open:
        lora_serial.write(raw_line.encode("utf-8"))
        mode = "HARDWARE_UART"
    else:
        mode = "SIMULATED_GATEWAY"
    return {"mode": mode, "bytes": len(raw_line), "packet": packet}


# ---------------------------------------------------------------------------
# In-Memory Field & Robot State (Synced with 7-Step Frontend)
# ---------------------------------------------------------------------------
def create_default_beds() -> List[dict]:
    crops = [
        ("BED-01", "Kashi Aman Tomato", "Rabi", 32, 65, 29),
        ("BED-02", "Kashi Aman Tomato", "Rabi", 32, 65, 31),
        ("BED-03", "Kashi Kanchan Cowpea", "Rabi", 30, 55, 27),
        ("BED-04", "Kashi Pragati Okra", "Rabi", 34, 50, 33),
        ("BED-05", "Kashi Anmol Chilli", "Rabi", 32, 75, 28),
        ("BED-06", "Kashi Taru Brinjal", "Rabi", 40, 70, 30),
    ]
    return [
        {
            "id": cid,
            "crop": crop,
            "season": season,
            "area_m2": area,
            "days_to_harvest": dth,
            "current_day": 0,
            "moisture_pct": moist,
            "valve_open": False,
            "stage": "Planned",
            "harvested_kg": 0.0,
            "clean_verified": False,
        }
        for cid, crop, season, area, dth, moist in crops
    ]


field_state: dict = {
    "bot_id": "AIRBOT-BASE-01",
    "connected": True,
    "battery_pct": 92,
    "link_mode": "LoRa 865.5 MHz + Wi-Fi",
    "rssi_dbm": -74,
    "estop_active": False,
    "gesture_state": "Map saved",
    "current_step": 1,
    "season": "Rabi",
    "map_saved": True,
    "plot_width_m": 10.0,
    "plot_length_m": 20.0,
    "area_m2": 200.0,
    "terra": {
        "already_ploughed": False,
        "moisture_pct": 28,
        "grass_cut": False,
        "tilled": False,
        "clean_photo_ts": None,
    },
    "sence": {
        "manure_pct": 0,
        "spray_pct": 0,
        "seeds_pct": 0,
        "completed": False,
    },
    "beds": create_default_beds(),
    "completed_cycles": [],
    "event_log": [
        {
            "ts": datetime.now().strftime("%H:%M:%S"),
            "step": 1,
            "msg": "AIRBOT-BASE-01 online · Saved map (200 m²) loaded",
        }
    ],
}


def log_event(step: int, msg: str) -> None:
    field_state["event_log"].insert(
        0,
        {
            "ts": datetime.now().strftime("%H:%M:%S"),
            "step": step,
            "msg": msg,
        },
    )
    field_state["event_log"] = field_state["event_log"][:40]


# ---------------------------------------------------------------------------
# Pydantic Request Schemas
# ---------------------------------------------------------------------------
class EstopRequest(BaseModel):
    active: bool


class MapSaveRequest(BaseModel):
    width_m: float
    length_m: float
    gesture_state: str = "Map saved"


class SeasonPlanRequest(BaseModel):
    season: str
    crop_targets_kg: Dict[str, float]


class TerraRequest(BaseModel):
    already_ploughed: bool
    moisture_pct: int
    action: str  # "scan" | "cut_grass" | "till" | "photo"


class ValveRequest(BaseModel):
    bed_id: str
    valve_open: bool


# ---------------------------------------------------------------------------
# REST Endpoints for All 7 Workflow Steps
# ---------------------------------------------------------------------------
@app.get("/api/v1/status")
async def get_status():
    return field_state


@app.post("/api/v1/estop")
async def trigger_estop(req: EstopRequest):
    field_state["estop_active"] = req.active
    if req.active:
        for bed in field_state["beds"]:
            bed["valve_open"] = False
    lora = dispatch_lora_packet("ESTOP", {"active": req.active})
    log_event(field_state["current_step"], f"E-STOP set to {req.active}")
    return {"ok": True, "estop_active": req.active, "lora": lora}


@app.post("/api/v1/map/save")
async def save_map(req: MapSaveRequest):
    if field_state["estop_active"]:
        raise HTTPException(status_code=423, detail="Release E-STOP before mapping.")
    area = round(req.width_m * req.length_m, 1)
    field_state["plot_width_m"] = req.width_m
    field_state["plot_length_m"] = req.length_m
    field_state["area_m2"] = area
    field_state["map_saved"] = True
    field_state["gesture_state"] = req.gesture_state
    field_state["current_step"] = 2
    lora = dispatch_lora_packet("MAP_SAVE", {"area_m2": area})
    log_event(2, f"Rope-fence boundary saved ({area} m²)")
    return {"ok": True, "area_m2": area, "lora": lora}


@app.post("/api/v1/plan/apply")
async def apply_season_plan(req: SeasonPlanRequest):
    field_state["season"] = req.season
    field_state["current_step"] = 3
    total_kg = sum(req.crop_targets_kg.values())
    lora = dispatch_lora_packet("PLAN_SET", {"season": req.season, "target_kg": total_kg})
    log_event(3, f"{req.season} plan updated · Target yield {total_kg} kg")
    return {"ok": True, "season": req.season, "total_target_kg": total_kg, "lora": lora}


@app.post("/api/v1/terra/scan")
async def run_terra(req: TerraRequest):
    if field_state["estop_active"]:
        raise HTTPException(status_code=423, detail="E-STOP is active.")
    if req.moisture_pct > 38 and req.action in ("till", "scan"):
        raise HTTPException(
            status_code=400,
            detail=f"Wet-clay safety lockout: soil moisture {req.moisture_pct}% exceeds 38% VWC limit.",
        )
    field_state["terra"]["already_ploughed"] = req.already_ploughed
    field_state["terra"]["moisture_pct"] = req.moisture_pct
    field_state["current_step"] = 4

    if req.action == "cut_grass":
        field_state["terra"]["grass_cut"] = True
    elif req.action in ("till", "scan"):
        field_state["terra"]["tilled"] = True
    elif req.action == "photo":
        field_state["terra"]["clean_photo_ts"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        for bed in field_state["beds"]:
            bed["stage"] = "Prepared"

    lora = dispatch_lora_packet("TERRA", {"action": req.action, "moisture": req.moisture_pct})
    log_event(4, f"Terra action '{req.action}' completed at {req.moisture_pct}% moisture")
    return {"ok": True, "terra": field_state["terra"], "lora": lora}


@app.post("/api/v1/sence/sow")
async def run_sence_sow():
    if field_state["estop_active"]:
        raise HTTPException(status_code=423, detail="E-STOP is active.")
    field_state["current_step"] = 5
    field_state["sence"] = {
        "manure_pct": 100,
        "spray_pct": 100,
        "seeds_pct": 100,
        "completed": True,
    }
    for bed in field_state["beds"]:
        bed["stage"] = "Growing"
        bed["current_day"] = 1
    lora = dispatch_lora_packet("SENCE_SOW", {"beds": len(field_state["beds"])})
    log_event(5, "Manure, Bio-Spray, and Seeds sown across all 6 beds")
    return {"ok": True, "sence": field_state["sence"], "lora": lora}


@app.post("/api/v1/water/valve")
async def set_drip_valve(req: ValveRequest):
    if field_state["estop_active"] and req.valve_open:
        raise HTTPException(status_code=423, detail="Cannot open valves during E-STOP.")
    field_state["current_step"] = 6
    target_bed = None
    for bed in field_state["beds"]:
        if bed["id"] == req.bed_id:
            bed["valve_open"] = req.valve_open
            if req.valve_open:
                bed["moisture_pct"] = min(36, bed["moisture_pct"] + 6)
            target_bed = bed
            break
    if not target_bed:
        raise HTTPException(status_code=404, detail="Bed not found")
    lora = dispatch_lora_packet("VALVE", {"bed": req.bed_id, "open": req.valve_open})
    log_event(6, f"{req.bed_id} solenoid valve {'OPENED' if req.valve_open else 'CLOSED'}")
    return {"ok": True, "bed": target_bed, "lora": lora}


@app.post("/api/v1/harvest/bed/{bed_id}")
async def harvest_single_bed(bed_id: str):
    if field_state["estop_active"]:
        raise HTTPException(status_code=423, detail="E-STOP is active.")
    field_state["current_step"] = 7
    for bed in field_state["beds"]:
        if bed["id"] == bed_id:
            bed["stage"] = "Harvested"
            bed["valve_open"] = False
            bed["harvested_kg"] = round(bed["area_m2"] * 3.2, 1)
            bed["clean_verified"] = True
            lora = dispatch_lora_packet("HARVEST_BED", {"bed": bed_id, "kg": bed["harvested_kg"]})
            log_event(7, f"{bed_id} harvested ({bed['harvested_kg']} kg) · 0% left verified")
            return {"ok": True, "bed": bed, "lora": lora}
    raise HTTPException(status_code=404, detail="Bed not found")


@app.post("/api/v1/harvest/complete-cycle")
async def complete_cycle_and_reset():
    """Archives harvested yield, keeps saved map, rotates season, and returns to Step 1."""
    total_kg = round(sum(b["harvested_kg"] for b in field_state["beds"]), 1)
    season_order = ["Rabi", "Zaid", "Kharif"]
    old_season = field_state["season"]
    next_season = season_order[(season_order.index(old_season) + 1) % len(season_order)]

    summary = {
        "completed_at": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "season": old_season,
        "total_kg": total_kg,
        "area_m2": field_state["area_m2"],
    }
    field_state["completed_cycles"].insert(0, summary)
    field_state["season"] = next_season
    field_state["current_step"] = 1
    field_state["terra"] = {
        "already_ploughed": False,
        "moisture_pct": 28,
        "grass_cut": False,
        "tilled": False,
        "clean_photo_ts": None,
    }
    field_state["sence"] = {
        "manure_pct": 0,
        "spray_pct": 0,
        "seeds_pct": 0,
        "completed": False,
    }
    field_state["beds"] = create_default_beds()
    for bed in field_state["beds"]:
        bed["season"] = next_season

    lora = dispatch_lora_packet("CYCLE_RESET", {"next_season": next_season, "step": 1})
    log_event(1, f"{old_season} harvest complete ({total_kg} kg) · Returned to Step 1 ({next_season})")
    return {"ok": True, "summary": summary, "next_season": next_season, "step": 1, "lora": lora}


# ---------------------------------------------------------------------------
# WebSocket Live Telemetry Stream (/ws/telemetry)
# ---------------------------------------------------------------------------
@app.websocket("/ws/telemetry")
async def telemetry_socket(websocket: WebSocket):
    await websocket.accept()
    try:
        while True:
            await websocket.send_json(
                {
                    "type": "TELEMETRY",
                    "ts": datetime.now().strftime("%H:%M:%S"),
                    "bot_id": field_state["bot_id"],
                    "battery_pct": field_state["battery_pct"],
                    "rssi_dbm": field_state["rssi_dbm"],
                    "current_step": field_state["current_step"],
                    "estop_active": field_state["estop_active"],
                    "area_m2": field_state["area_m2"],
                }
            )
            await asyncio.sleep(2.0)
    except WebSocketDisconnect:
        pass
