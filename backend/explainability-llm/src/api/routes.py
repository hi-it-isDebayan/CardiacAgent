import hashlib
import json
from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional, Dict, Any
from src.lib.prompt_builder import build_prompt
from src.lib.llm_client import call_llm
from src.lib.narrative_parser import parse_narrative

router = APIRouter()

class FusedOutput(BaseModel):
    log_id: str
    patient_metadata: Optional[Dict[str, Any]] = {}
    agent_outputs: Optional[Dict[str, Any]] = {}
    fused_output: Optional[Dict[str, Any]] = {}

class LLMResponse(BaseModel):
    narrative: Dict[str, Any]
    raw_data_hash: str
    log_id: str

@router.post('/explain', response_model=LLMResponse)
async def explain(payload: FusedOutput):
    prompt = build_prompt(payload.model_dump())
    raw_text = await call_llm(prompt)
    narrative = parse_narrative(raw_text)
    raw_data = payload.fused_output or payload.agent_outputs
    raw_data_hash = hashlib.sha256(json.dumps(raw_data, sort_keys=True).encode()).hexdigest()[:16]
    return LLMResponse(
        narrative=narrative,
        raw_data_hash=raw_data_hash,
        log_id=payload.log_id,
    )