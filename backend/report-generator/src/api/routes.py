from datetime import datetime, timezone
from fastapi import APIRouter, Response
from pydantic import BaseModel
from typing import Optional, Dict, Any
from src.lib.report_templates import assemble_report
from src.lib.pdf_generator import generate_pdf

router = APIRouter()

class ReportRequest(BaseModel):
    log_id: str
    patient_metadata: Optional[Dict[str, Any]] = {}
    agent_raw: Optional[Dict[str, Any]] = {}
    fused_output: Optional[Dict[str, Any]] = None
    validated_narrative: Optional[Dict[str, Any]] = None
    audit: Optional[Dict[str, Any]] = None
    created_at: Optional[str] = None

class ReportResponse(BaseModel):
    log_id: str
    report: Dict[str, Any]

@router.post('/generate-report', response_model=ReportResponse)
async def generate_report(payload: ReportRequest):
    report = assemble_report(payload.model_dump())
    return ReportResponse(log_id=payload.log_id, report=report)

@router.post('/generate-pdf')
async def generate_pdf_endpoint(payload: ReportRequest):
    report_data = assemble_report(payload.model_dump())
    filepath = generate_pdf(payload.log_id, report_data)
    with open(filepath, 'rb') as f:
        content = f.read()
    return Response(
        content=content,
        media_type='application/pdf',
        headers={'Content-Disposition': f'attachment; filename="{payload.log_id}.pdf"'},
    )