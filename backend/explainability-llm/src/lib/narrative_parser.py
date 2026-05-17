import json
import re
from typing import Dict, Any, Optional

def parse_narrative(raw_text: str) -> Dict[str, Any]:
    cleaned = raw_text.strip()
    json_match = re.search(r'\{[\s\S]*\}', cleaned)
    if json_match:
        cleaned = json_match.group()
    try:
        parsed = json.loads(cleaned)
        return {
            'findings': parsed.get('findings', ['No findings extracted.']),
            'impressions': parsed.get('impressions', ['No impressions extracted.']),
            'recommendations': parsed.get('recommendations', ['No recommendations extracted.']),
        }
    except json.JSONDecodeError:
        sections = _parse_sections(cleaned)
        if sections:
            return sections
        return {
            'findings': [cleaned[:500]],
            'impressions': ['Could not parse structured narrative.'],
            'recommendations': ['Review raw data.'],
        }

def _parse_sections(text: str) -> Optional[Dict[str, Any]]:
    result = {}
    current_key = None
    buffer = []
    section_headers = {'findings', 'impressions', 'recommendations'}

    for line in text.split('\n'):
        stripped = line.strip().lower().rstrip(':')
        if stripped in section_headers:
            if current_key and buffer:
                result[current_key] = [l for l in buffer if l.strip()]
                buffer = []
            current_key = stripped
        elif current_key:
            buffer.append(line.strip())

    if current_key and buffer:
        result[current_key] = [l for l in buffer if l.strip()]

    if 'findings' in result or 'impressions' in result or 'recommendations' in result:
        result.setdefault('findings', ['No findings extracted.'])
        result.setdefault('impressions', ['No impressions extracted.'])
        result.setdefault('recommendations', ['No recommendations extracted.'])
        return result

    return None