from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional, Dict, Any, List
from src.lib.validator import walk_json_for_values, verify_values_in_narrative
from src.lib.supplementer import supplement_narrative
from src.lib.quality_checker import check_quality

router = APIRouter()

class AuditRequest(BaseModel):
    log_id: str
    narrative: Dict[str, Any]
    agent_outputs: Dict[str, Any]
    quality_threshold: Optional[float] = 0.70

class AuditResponse(BaseModel):
    audit_status: str
    validated_narrative: Dict[str, Any]
    checks: Dict[str, Any]
    supplements_added: List[str]
    doctor_alert: Optional[Dict[str, Any]] = None

@router.post('/audit', response_model=AuditResponse)
async def audit(payload: AuditRequest):
    narrative = payload.narrative
    agent_outputs = payload.agent_outputs
    threshold = payload.quality_threshold

    narrative_text = _narrative_to_text(narrative)

    all_values = {}
    for agent_id, output in agent_outputs.items():
        if isinstance(output, dict):
            all_values[agent_id] = walk_json_for_values(output)

    all_verified = []
    all_missing = []
    agent_totals = {}

    for agent_id, values in all_values.items():
        verified, missing = verify_values_in_narrative(values, narrative_text)
        all_verified.extend(verified)
        all_missing.extend(missing)
        agent_totals[agent_id] = {'total': len(values), 'verified': len(verified), 'missing': len(missing)}

    validated_narrative = narrative
    supplements = []

    if all_missing:
        validated_narrative, supplements = supplement_narrative(narrative, all_missing)

    quality_result = check_quality(agent_outputs, threshold)

    audit_status = 'auto_pass'
    doctor_alert = None

    if quality_result['needs_doctor']:
        audit_status = 'needs_doctor'
        doctor_alert = _build_doctor_alert(quality_result, all_values)

    total_values = sum(v['total'] for v in agent_totals.values())
    total_verified = sum(v['verified'] for v in agent_totals.values())
    total_missing = sum(v['missing'] for v in agent_totals.values())

    return AuditResponse(
        audit_status=audit_status,
        validated_narrative=validated_narrative,
        checks={
            'total_values': total_values,
            'verified': total_verified,
            'supplemented': len(supplements),
            'failed': total_missing - len(supplements),
            'per_agent': agent_totals,
        },
        supplements_added=supplements,
        doctor_alert=doctor_alert,
    )

def _narrative_to_text(narrative: Dict[str, Any]) -> str:
    parts = []
    for section in ['findings', 'impressions', 'recommendations']:
        items = narrative.get(section, [])
        if isinstance(items, list):
            for item in items:
                if isinstance(item, str):
                    parts.append(item)
                elif isinstance(item, dict):
                    for v in item.values():
                        if isinstance(v, str):
                            parts.append(v)
        elif isinstance(items, str):
            parts.append(items)
    return ' '.join(parts)

def _build_doctor_alert(quality_result: Dict[str, Any], all_values: Dict[str, List]) -> Dict[str, Any]:
    failed_agents = quality_result.get('failed_agents', [])
    agent_id = failed_agents[0] if failed_agents else 'unknown'
    values = all_values.get(agent_id, [])

    features = {}
    severity_scores = {}
    for path, val in values:
        top_key = path.split('.')[0]
        if top_key:
            features[path] = val

    for path, val in values:
        if 'severity' in path.lower() or 'score' in path.lower():
            severity_scores[path] = val

    return {
        'agent_id': agent_id,
        'quality_index': quality_result.get('lowest_quality', 0),
        'threshold': quality_result.get('threshold', 0.70),
        'reasoning': f'Agent {agent_id} quality index {quality_result.get("lowest_quality", 0):.2f} is below threshold {quality_result.get("threshold", 0.70):.2f}.',
        'extracted_features': {k: v for k, v in features.items() if isinstance(v, (int, float))},
        'severity_scores': severity_scores,
    }