export function mergeAgentOutputs({ log_id, patient_metadata, agent_outputs, available_agents }) {
  const agentResults = {}
  const mergedFeatures = {}
  let allSeverityFlags = []
  let totalConfidence = 0
  let totalQuality = 0
  let agentCount = 0

  for (const agent of agent_outputs) {
    const agentId = agent.agent_id || 'unknown'
    agentResults[agentId] = agent

    agentCount++
    if (agent.quality_index != null) {
      totalQuality += agent.quality_index
    } else {
      totalQuality += 0.5
    }

    if (agent.confidence_scores?.overall != null) {
      totalConfidence += agent.confidence_scores.overall
    }

    if (agent.features) {
      const modality = agent.modality || agentId
      mergedFeatures[modality] = agent.features
    }

    if (agent.severity_flags && Array.isArray(agent.severity_flags)) {
      allSeverityFlags = allSeverityFlags.concat(agent.severity_flags)
    }
  }

  let crossCorrelations = []
  if (agentCount > 1) {
    crossCorrelations = generateCrossCorrelations(agentResults)
  }

  const perModelConfidence = {}
  for (const agent of agent_outputs) {
    if (agent.confidence_scores?.per_model) {
      for (const [model, score] of Object.entries(agent.confidence_scores.per_model)) {
        if (!perModelConfidence[model]) perModelConfidence[model] = []
        perModelConfidence[model].push(score)
      }
    }
  }
  const averagedPerModel = {}
  for (const [model, scores] of Object.entries(perModelConfidence)) {
    averagedPerModel[model] = scores.reduce((a, b) => a + b, 0) / scores.length
  }

  return {
    log_id,
    patient_metadata: patient_metadata || {},
    available_agents,
    agent_results: agentResults,
    merged_features: mergedFeatures,
    severity_flags: allSeverityFlags,
    confidence_scores: {
      overall: agentCount > 0 ? totalConfidence / agentCount : 0,
      per_model: averagedPerModel,
    },
    quality_index: agentCount > 0 ? totalQuality / agentCount : 0,
    cross_correlations: crossCorrelations,
    fused_at: new Date().toISOString(),
  }
}

function generateCrossCorrelations(agentResults) {
  const correlations = []
  const agentIds = Object.keys(agentResults)

  for (let i = 0; i < agentIds.length; i++) {
    for (let j = i + 1; j < agentIds.length; j++) {
      const a = agentIds[i]
      const b = agentIds[j]
      correlations.push({
        agents: [a, b],
        correlation: null,
        note: `Cross-correlation between ${a} and ${b} — pending implementation`,
      })
    }
  }

  return correlations
}