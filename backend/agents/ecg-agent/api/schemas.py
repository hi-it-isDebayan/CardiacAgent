from pydantic import BaseModel
from typing import Optional


class PredictRequest(BaseModel):
    log_id: str
    dat_url: str
    hea_url: str
    patient_note: Optional[str] = ""


class ClinicalPrediction(BaseModel):
    status: str
    confidence_score: float
    primary_finding: Optional[str] = None
    error: Optional[str] = None


class SignalMetrics(BaseModel):
    signal_quality_index: float
    noise_baseline_removed: bool


class Metadata(BaseModel):
    agent_id: str
    modality: str
    artifact_reference: str


class PredictResponse(BaseModel):
    log_id: str
    metadata: Metadata
    clinical_prediction: ClinicalPrediction
    signal_metrics: SignalMetrics
    timestamp: str
