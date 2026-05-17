from fastapi import APIRouter, HTTPException
from api.schemas import PredictRequest, PredictResponse
from datetime import datetime, timezone

router = APIRouter()

@router.post("/predict", response_model=PredictResponse)
async def predict(request: PredictRequest):
    if not request.dat_url or not request.hea_url:
        raise HTTPException(status_code=400, detail="dat_url and hea_url are required")

    return PredictResponse(
        agent_id="ecg_agent",
        modality="ecg_12_lead",
        features={
            "heart_rate": 72,
            "pr_interval_ms": 160,
            "qrs_duration_ms": 98,
            "qt_interval_ms": 400,
            "qtc_ms": 420,
            "p_wave_axis": 45,
            "qrs_axis": 30,
            "t_wave_axis": 25,
            "st_elevation_mm": 0.5,
            "arrhythmia_probability": 0.12,
        },
        confidence_scores={
            "overall": 0.92,
            "rhythm_analysis": 0.95,
            "morphology": 0.88,
            "interval_measurement": 0.94,
        },
        quality_index=0.89,
        pipeline_metadata={
            "agent_version": "mock-1.0",
            "processing_time_ms": 45,
            "model": "mock",
            "status": "completed",
        },
    )


@router.get("/health")
async def health():
    return {
        "status": "ok",
        "service": "ecg-agent",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
