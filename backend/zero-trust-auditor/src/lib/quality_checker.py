from typing import Dict, Any, List

def check_quality(agent_outputs: Dict[str, Any], threshold: float = 0.70) -> Dict[str, Any]:
    failed_agents: List[str] = []
    qualities: List[float] = []

    for agent_id, output in agent_outputs.items():
        if not isinstance(output, dict):
            continue
        q = output.get('quality_index')
        if q is not None:
            qualities.append(q)
            if q < threshold:
                failed_agents.append(agent_id)

    lowest_quality = min(qualities) if qualities else 0.0
    avg_quality = sum(qualities) / len(qualities) if qualities else 0.0

    return {
        'needs_doctor': len(failed_agents) > 0,
        'failed_agents': failed_agents,
        'lowest_quality': lowest_quality,
        'avg_quality': avg_quality,
        'threshold': threshold,
    }