from typing import Dict, Any, List, Tuple

def walk_json_for_values(obj: Dict[str, Any], prefix: str = '') -> List[Tuple[str, Any]]:
    results = []
    for key, value in obj.items():
        path = f'{prefix}.{key}' if prefix else key
        if isinstance(value, dict):
            results.extend(walk_json_for_values(value, path))
        elif isinstance(value, list):
            for i, item in enumerate(value):
                item_path = f'{path}[{i}]'
                if isinstance(item, (dict, list)):
                    results.extend(walk_json_for_values(item, item_path) if isinstance(item, dict) else _walk_list(item, item_path))
                else:
                    results.append((item_path, item))
        elif isinstance(value, (int, float)) and not isinstance(value, bool):
            results.append((path, value))
    return results

def _walk_list(items: List, prefix: str) -> List[Tuple[str, Any]]:
    results = []
    for i, item in enumerate(items):
        path = f'{prefix}[{i}]'
        if isinstance(item, dict):
            results.extend(walk_json_for_values(item, path))
        elif isinstance(item, list):
            results.extend(_walk_list(item, path))
        elif isinstance(item, (int, float)) and not isinstance(item, bool):
            results.append((path, item))
    return results

def verify_values_in_narrative(values: List[Tuple[str, Any]], narrative_text: str) -> Tuple[List[Tuple[str, Any]], List[Tuple[str, Any]]]:
    verified = []
    missing = []

    for path, value in values:
        value_str = _format_value(value)
        if value_str and value_str in narrative_text:
            verified.append((path, value))
        else:
            alt_representations = _generate_alternatives(path, value)
            found = any(alt in narrative_text for alt in alt_representations)
            if found:
                verified.append((path, value))
            else:
                missing.append((path, value))

    return verified, missing

def _format_value(value) -> str:
    if isinstance(value, float):
        if value == int(value):
            return str(int(value))
        return f'{value:.2f}' if abs(value) < 100 else f'{value:.1f}'
    return str(value)

def _generate_alternatives(path: str, value) -> List[str]:
    alts = [_format_value(value)]

    if isinstance(value, float):
        alts.append(f'{value:.1f}')
        alts.append(str(round(value, 1)))
        alts.append(str(round(value)))
        if value == int(value):
            alts.append(str(int(value)))

    key = path.split('.')[-1].lower()
    friendly_map = {
        'heart_rate': 'bpm', 'hr': 'bpm',
        'qt_interval': 'ms', 'qtc': 'ms',
        'pr_interval': 'ms', 'qrs_duration': 'ms',
        'st_elevation': 'mm', 'st_depression': 'mm',
    }
    for term, unit in friendly_map.items():
        if term in key:
            alts.append(f'{_format_value(value)}{unit}')
            alts.append(f'{_format_value(value)} {unit}')

    if isinstance(value, (int, float)):
        alts.append(f'{value}')

    return list(set(alts))