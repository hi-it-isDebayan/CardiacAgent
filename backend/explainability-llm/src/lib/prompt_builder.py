from typing import Dict, Any

def build_prompt(payload: Dict[str, Any]) -> str:
    note = (payload.get('patient_metadata') or {}).get('note', 'No clinical note provided.')
    fused = payload.get('fused_output') or {}
    agent_outputs = payload.get('agent_outputs') or {}

    lines = [
        'You are a cardiology AI assistant. Given the patient data below, output a JSON object with exactly three keys:',
        '"findings": a list of plain strings, each describing one measured observation. Example: "Heart rate 88 bpm."',
        '"impressions": a list of plain strings, each describing a diagnostic interpretation. Example: "Normal sinus rhythm."',
        '"recommendations": a list of plain strings, each describing a next step. Example: "Repeat ECG in 2 hours."',
        'Do NOT use objects with sub-keys. Every item must be a plain string. Be specific, cite numeric values.',
        '',
        f'Patient note: {note}',
        '',
    ]

    if fused.get('merged_features'):
        lines.append('Fused features:')
        for modality, features in fused['merged_features'].items():
            lines.append(f'  [{modality}]:')
            _flatten_features(features, lines, indent=4)
        lines.append('')

    if fused.get('severity_flags'):
        lines.append('Severity flags:')
        for flag in fused['severity_flags']:
            lines.append(f'  - {flag.get("feature")}: {flag.get("value")} (threshold: {flag.get("threshold")}, severity: {flag.get("severity")})')
        lines.append('')

    if fused.get('quality_index') is not None:
        lines.append(f'Overall quality index: {fused["quality_index"]:.2f}')
        lines.append('')

    for agent_id, output in agent_outputs.items():
        if isinstance(output, dict) and output.get('clinical_notes'):
            lines.append(f'Clinical notes from {agent_id}:')
            for note_text in output['clinical_notes']:
                lines.append(f'  - {note_text}')
            lines.append('')

    lines.append('Respond with valid JSON only, no markdown formatting.')
    return '\n'.join(lines)

def _flatten_features(obj, lines, indent=2):
    prefix = ' ' * indent
    if isinstance(obj, dict):
        for k, v in obj.items():
            if isinstance(v, (dict, list)):
                lines.append(f'{prefix}{k}:')
                _flatten_features(v, lines, indent + 2)
            else:
                lines.append(f'{prefix}{k}: {v}')
    elif isinstance(obj, list):
        for item in obj:
            _flatten_features(item, lines, indent)
    else:
        lines.append(f'{prefix}{obj}')