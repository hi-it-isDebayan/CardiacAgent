from typing import Dict, Any, List, Tuple

def supplement_narrative(narrative: Dict[str, Any], missing_values: List[Tuple[str, Any]]) -> Tuple[Dict[str, Any], List[str]]:
    supplements = []

    for path, value in missing_values:
        sentence = _value_to_sentence(path, value)
        if sentence:
            supplements.append(sentence)

    if supplements:
        findings = narrative.get('findings', [])
        if isinstance(findings, list):
            narrative['findings'] = findings + supplements
        else:
            narrative['findings'] = supplements

        if 'supplement_note' not in narrative:
            narrative['supplement_note'] = f'{len(supplements)} value(s) auto-supplemented by auditor.'
        else:
            narrative['supplement_note'] += f' {len(supplements)} value(s) auto-supplemented by auditor.'

    return narrative, supplements

def _value_to_sentence(path: str, value) -> str:
    key = path.split('.')[-1].replace('_', ' ').title()

    if isinstance(value, float):
        formatted = f'{value:.2f}' if abs(value) < 100 else f'{value:.1f}'
    else:
        formatted = str(value)

    unit_map = {
        'Heart Rate': 'bpm', 'Hr': 'bpm',
        'Qt Interval': 'ms', 'Qtc': 'ms',
        'Pr Interval': 'ms', 'Qrs Duration': 'ms',
        'St Elevation': 'mm', 'St Depression': 'mm',
        'T Wave Amplitude': 'mV', 'P Wave Amplitude': 'mV',
        'R Amplitude': 'mV', 'S Amplitude': 'mV',
        'Quality Index': '', 'Score': '',
    }

    unit = ''
    for term, u in unit_map.items():
        if term.lower() in key.lower():
            unit = u
            break

    unit_str = f' {unit}' if unit else ''
    return f'{key} measured at {formatted}{unit_str}.'