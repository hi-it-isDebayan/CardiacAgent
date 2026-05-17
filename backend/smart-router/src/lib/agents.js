const SCM_URL = process.env.SCM_URL || 'http://localhost:3002'
const AGENT_TIMEOUT = 120000  // 2 min per agent
const PIPELINE_TIMEOUT = 120000 // 2 min per pipeline step

// ─── Agent Routing Table ──────────────────────────────────────────

export const AGENT_REGISTRY = {
  ecg: {
    url: process.env.ECG_AGENT_URL || 'http://localhost:8000',
    modality: 'ecg_12_lead',
    priority: 1,
  },
  segmentation: {
    url: process.env.SEGMENTATION_AGENT_URL,
    modality: 'echo',
    priority: 2,
  },
  structural: {
    url: process.env.STRUCTURAL_AGENT_URL,
    modality: 'mri',
    priority: 3,
  },
  blockage: {
    url: process.env.BLOCKAGE_AGENT_URL,
    modality: 'angiography',
    priority: 4,
  },
  flow: {
    url: process.env.FLOW_AGENT_URL,
    modality: 'doppler',
    priority: 5,
  },
}

export function getActiveAgents() {
  return Object.entries(AGENT_REGISTRY)
    .filter(([, cfg]) => cfg.url)
    .sort((a, b) => a[1].priority - b[1].priority)
    .map(([id, cfg]) => ({ id, ...cfg }))
}

// ─── SCM (Shared Clinical Memory) API ────────────────────────────

async function scmFetch(method, path, body) {
  const url = `${SCM_URL}${path}`
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  }
  if (body) opts.body = JSON.stringify(body)

  try {
    const res = await fetch(url, opts)
    if (!res.ok) {
      const err = await res.text()
      console.warn(`SCM ${method} ${path} returned ${res.status}: ${err}`)
      return null
    }
    return await res.json()
  } catch (err) {
    console.warn(`SCM ${method} ${path} failed:`, err.message)
    return null
  }
}

export async function createPipelineRun(log_id, patient_note) {
  return scmFetch('POST', '/memory/pipeline-runs', { log_id, patient_note })
}

export async function updatePipelineStatus(log_id, status) {
  return scmFetch('PATCH', `/memory/pipeline-runs/${log_id}`, { status })
}

export async function storeAgentOutput(log_id, agent_id, modality, raw_json, quality_index) {
  return scmFetch('POST', `/memory/pipeline-runs/${log_id}/agent-outputs`, {
    agent_id, modality, raw_json, quality_index,
  })
}

export async function storeFusionOutput(log_id, fused_json) {
  return scmFetch('PUT', `/memory/pipeline-runs/${log_id}/fusion`, { fused_json })
}

export async function storeExplainabilityOutput(log_id, narrative_json, raw_data_hash) {
  return scmFetch('PUT', `/memory/pipeline-runs/${log_id}/explainability`, { narrative_json, raw_data_hash })
}

export async function storeAuditOutput(log_id, auditData) {
  const { audit_status, validated_narrative, supplements_added, doctor_alert } = auditData
  return scmFetch('PUT', `/memory/pipeline-runs/${log_id}/audit`, {
    audit_status, validated_narrative, supplements_added, doctor_alert,
  })
}

export async function storeFinalReport(log_id, report_json, status) {
  return scmFetch('PUT', `/memory/pipeline-runs/${log_id}/final-report`, { report_json, status })
}

// ─── Call Agent (forward file paths) ────────────────────────────

export async function callAgent(agentUrl, log_id, datPath, heaPath, patient_note) {
  const payload = {
    log_id,
    dat_url: datPath,
    hea_url: heaPath,
    patient_note: patient_note || '',
  }

  try {
    const res = await fetch(`${agentUrl}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(AGENT_TIMEOUT),
    })

    if (!res.ok) {
      throw new Error(`Agent returned ${res.status}`)
    }

    return await res.json()
  } catch (err) {
    console.error(`Agent at ${agentUrl} failed:`, err.message)
    return null
  }
}

// ─── Pipeline Services (fusion → LLM → auditor → report) ─────────

export async function callFusion(fusedPayload) {
  const url = process.env.FUSION_URL || 'http://localhost:8100'
  try {
    const res = await fetch(`${url}/fuse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fusedPayload),
      signal: AbortSignal.timeout(PIPELINE_TIMEOUT),
    })
    if (!res.ok) return null
    return await res.json()
  } catch (err) {
    console.error('Fusion engine failed:', err.message)
    return null
  }
}

export async function callLLM(llmPayload) {
  const url = process.env.LLM_URL || 'http://localhost:8200'
  try {
    const res = await fetch(`${url}/explain`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(llmPayload),
      signal: AbortSignal.timeout(PIPELINE_TIMEOUT),
    })
    if (!res.ok) return null
    return await res.json()
  } catch (err) {
    console.error('LLM failed:', err.message)
    return null
  }
}

export async function callAuditor(auditPayload) {
  const url = process.env.AUDITOR_URL || 'http://localhost:8300'
  try {
    const res = await fetch(`${url}/audit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(auditPayload),
      signal: AbortSignal.timeout(PIPELINE_TIMEOUT),
    })
    if (!res.ok) return null
    return await res.json()
  } catch (err) {
    console.error('Auditor failed:', err.message)
    return null
  }
}

export async function callReportGenerator(reportPayload) {
  const url = process.env.REPORT_URL || 'http://localhost:8400'
  try {
    const res = await fetch(`${url}/generate-report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reportPayload),
      signal: AbortSignal.timeout(PIPELINE_TIMEOUT),
    })
    if (!res.ok) return null
    return await res.json()
  } catch (err) {
    console.error('Report generator failed:', err.message)
    return null
  }
}
