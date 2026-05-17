from datetime import datetime, timezone
from typing import Dict, Any

def assemble_report(data: Dict[str, Any]) -> Dict[str, Any]:
    audit = data.get('audit') or {}
    agent_raw = data.get('agent_raw') or {}

    doctor_review_required = audit.get('status') == 'needs_doctor'

    quality_indices = []
    for agent_id, output in agent_raw.items():
        if isinstance(output, dict):
            q = output.get('quality_index')
            if q is not None:
                quality_indices.append(q)

    avg_quality = sum(quality_indices) / len(quality_indices) if quality_indices else None

    return {
        'log_id': data.get('log_id'),
        'patient_metadata': data.get('patient_metadata', {}),
        'agent_raw': agent_raw,
        'fused_output': data.get('fused_output'),
        'validated_narrative': data.get('validated_narrative'),
        'audit': {
            'status': audit.get('status', 'pending'),
            'checks': audit.get('checks', {}),
            'supplements_added': audit.get('supplements_added', []),
            'doctor_alert': audit.get('doctor_alert'),
        },
        'quality_summary': {
            'average_quality_index': round(avg_quality, 3) if avg_quality is not None else None,
            'lowest_quality_index': round(min(quality_indices), 3) if quality_indices else None,
            'agent_count': len(quality_indices),
        },
        'doctor_review': {
            'required': doctor_review_required,
            'reviewed_at': None,
            'decision': None,
        },
        'status': 'pending_review' if doctor_review_required else 'completed',
        'created_at': data.get('created_at') or datetime.now(timezone.utc).isoformat(),
        'completed_at': datetime.now(timezone.utc).isoformat(),
    }