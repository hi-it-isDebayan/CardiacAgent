from pydantic import BaseModel
from typing import Optional, Dict, Any


class PredictRequest(BaseModel):
    log_id: str
    dat_url: str
    hea_url: str
    patient_note: Optional[str] = ""


class PredictResponse(BaseModel):
    agent_id: str
    modality: str
    features: Dict[str, Any]
    confidence_scores: Dict[str, float]
    quality_index: float
    pipeline_metadata: Dict[str, Any]
