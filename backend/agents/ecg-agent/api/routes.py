from fastapi import APIRouter, HTTPException
from api.schemas import PredictRequest, PredictResponse, Metadata, ClinicalPrediction, SignalMetrics
from datetime import datetime, timezone

router = APIRouter()


@router.post("/predict", response_model=PredictResponse)
async def predict(request: PredictRequest):
    if not request.dat_url or not request.hea_url:
        raise HTTPException(status_code=400, detail="dat_url and hea_url are required")

    log_id = request.log_id

    # Placeholder — model will be plugged in here later
    # When the 1D CNN is ready, this is where it connects:
    #   1. Fetch .dat/.hea from Vercel Blob via request.dat_url / request.hea_url
    #   2. Preprocess with pipeline.py
    #   3. Run inference on model/cnn.py
    #   4. Return real results

    return PredictResponse(
        log_id=log_id,
        metadata=Metadata(
            agent_id="electrician_v1",
            modality="ecg_12_lead",
            artifact_reference=f"logs/raw/ecg_{log_id.removeprefix('ecg_')}.json",
        ),
        clinical_prediction=ClinicalPrediction(
            status="pending_model",
            confidence_score=0.0,
            primary_finding=None,
        ),
        signal_metrics=SignalMetrics(
            signal_quality_index=0.0,
            noise_baseline_removed=False,
        ),
        timestamp=datetime.now(timezone.utc).isoformat(),
    )


@router.get("/health")
async def health():
    return {
        "status": "ok",
        "service": "ecg-agent",
        "model": "not_loaded",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
