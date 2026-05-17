import { Router } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { generateLogId } from '../utils/logId.js'
import { getRecentAnalyses, insertPendingAnalysis, updateAnalysisResult } from '../db/neon.js'
import {
  getActiveAgents,
  createPipelineRun,
  updatePipelineStatus,
  callAgent,
  storeAgentOutput,
  callFusion,
  storeFusionOutput,
  callLLM,
  storeExplainabilityOutput,
  callAuditor,
  storeAuditOutput,
  callReportGenerator,
  storeFinalReport,
} from '../lib/agents.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const router = Router()

// Uploads directory
const UPLOADS_ROOT = path.resolve(__dirname, '..', '..', '..', '..', 'uploads')
const LOCAL_MODE = process.env.LOCAL_MODE !== 'false'

// ─── POST /ecg/predict — Full Pipeline ──────────────────────────

router.post('/ecg/predict', (req, res, next) => {
  // Generate log_id before multer to ensure single value for both files
  req._logId = generateLogId()

  const uploadDir = path.join(UPLOADS_ROOT, req._logId)
  fs.mkdirSync(uploadDir, { recursive: true })

  const storage = multer.diskStorage({
    destination: (req2, file, cb) => cb(null, uploadDir),
    filename: (req2, file, cb) => cb(null, file.originalname),
  })

  const upload = multer({
    storage,
    fileFilter: (req2, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase()
      if (ext === '.dat' || ext === '.hea') {
        cb(null, true)
      } else {
        cb(new Error(`Unsupported file type: ${ext}. Only .dat and .hea are allowed.`))
      }
    },
    limits: { fileSize: 50 * 1024 * 1024 },
  })

  upload.fields([
    { name: 'dat_file', maxCount: 1 },
    { name: 'hea_file', maxCount: 1 },
  ])(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message })
    }
    handlePredict(req, res).catch(next)
  })
})

async function handlePredict(req, res) {
  const datFile = req.files?.dat_file?.[0]
  const heaFile = req.files?.hea_file?.[0]
  const patientNote = req.body.patient_note || ''

  if (!datFile || !heaFile) {
    return res.status(400).json({
      error: 'Both dat_file and hea_file are required (form-data).',
    })
  }

  const log_id = req._logId
  const baseName = path.parse(datFile.originalname).name

  // File paths
  const datPath = datFile.path
  const heaPath = heaFile.path
  const publicUrl = process.env.PUBLIC_URL || ''

  console.log(`Pipeline started: ${log_id} (${baseName})`)

  // Record in local DB
  await insertPendingAnalysis({ log_id, dat_url: datPath, hea_url: heaPath, patient_note: patientNote })

  // Step 0: Create pipeline run in SCM
  await createPipelineRun(log_id, patientNote)
  await updatePipelineStatus(log_id, 'running')

  // ── Step 1: Route to Agents ──────────────────────────────────
  const activeAgents = getActiveAgents()
  const agentResults = []

  for (const agent of activeAgents) {
    console.log(`  → Calling agent: ${agent.id} at ${agent.url}`)

    const datUrl = LOCAL_MODE
      ? datPath
      : `${publicUrl}/uploads/${log_id}/${datFile.originalname}`
    const heaUrl = LOCAL_MODE
      ? heaPath
      : `${publicUrl}/uploads/${log_id}/${heaFile.originalname}`

    const result = await callAgent(agent.url, log_id, datUrl, heaUrl, patientNote)

    if (result) {
      // Ensure required fields
      result.log_id = log_id
      result.agent_id = agent.id
      result.modality = agent.modality
      result.timestamp = result.timestamp || new Date().toISOString()

      agentResults.push(result)

      // Store in SCM
      await storeAgentOutput(
        log_id,
        agent.id,
        agent.modality,
        result,
        result.quality_index ?? null,
      )
    } else {
      console.warn(`  ⚠ Agent ${agent.id} returned no result — skipping`)
    }
  }

  // ── Step 2: Fusion Engine ────────────────────────────────────
  let fusedOutput = null
  if (agentResults.length > 0) {
    const fusionPayload = {
      log_id,
      patient_metadata: { note: patientNote },
      agent_outputs: agentResults,
      available_agents: agentResults.map(a => a.agent_id),
    }

    fusedOutput = await callFusion(fusionPayload)
    if (fusedOutput) {
      fusedOutput.log_id = log_id
      await storeFusionOutput(log_id, fusedOutput)
    }
  }

  // ── Step 3: Explainability LLM ───────────────────────────────
  let llmOutput = null
  if (fusedOutput) {
    const llmPayload = {
      log_id,
      patient_metadata: { note: patientNote },
      agent_outputs: agentResults.reduce((acc, a) => {
        acc[a.agent_id] = a
        return acc
      }, {}),
      fused_output: fusedOutput,
    }

    llmOutput = await callLLM(llmPayload)
    if (llmOutput) {
      llmOutput.log_id = log_id
      await storeExplainabilityOutput(log_id, llmOutput.narrative || llmOutput, llmOutput.raw_data_hash)
    }
  }

  // ── Step 4: Zero-Trust Auditor ───────────────────────────────
  let auditOutput = null
  if (llmOutput) {
    const agentOutputsMap = agentResults.reduce((acc, a) => {
      acc[a.agent_id] = a
      return acc
    }, {})

    const auditPayload = {
      log_id,
      narrative: llmOutput.narrative || llmOutput,
      agent_outputs: agentOutputsMap,
      quality_threshold: 0.70,
    }

    auditOutput = await callAuditor(auditPayload)
    if (auditOutput) {
      auditOutput.log_id = log_id
      await storeAuditOutput(log_id, auditOutput)
    }
  }

  // ── Step 5: Report Generator ─────────────────────────────────
  let finalReport = null
  {
    const reportPayload = {
      log_id,
      patient_metadata: { note: patientNote },
      agent_raw: agentResults.reduce((acc, a) => {
        acc[a.agent_id] = a
        return acc
      }, {}),
      fused_output: fusedOutput,
      validated_narrative: auditOutput?.validated_narrative || llmOutput?.narrative || null,
      audit: auditOutput ? {
        status: auditOutput.audit_status,
        checks: auditOutput.checks,
        supplements_added: auditOutput.supplements_added,
        doctor_alert: auditOutput.doctor_alert,
      } : null,
      created_at: new Date().toISOString(),
    }

    finalReport = await callReportGenerator(reportPayload)
    if (finalReport) {
      finalReport.log_id = log_id
      const reportStatus = auditOutput?.audit_status === 'needs_doctor'
        ? 'doctor_review'
        : 'completed'
      await storeFinalReport(log_id, finalReport, reportStatus)
    }
  }

  // Step 6: Update pipeline status
  const finalStatus = auditOutput?.audit_status === 'needs_doctor'
    ? 'doctor_review'
    : agentResults.length > 0 ? 'completed' : 'unavailable'
  await updatePipelineStatus(log_id, finalStatus)

  // Step 7: Return result
  const response = {
    log_id,
    status: finalStatus,
    pipeline: {
      agents_ran: agentResults.map(a => a.agent_id),
      fusion_completed: !!fusedOutput,
      llm_completed: !!llmOutput,
      audit_completed: !!auditOutput,
      report_completed: !!finalReport,
    },
  }

  // Include full report if available
  if (finalReport) {
    response.report = finalReport
  } else if (auditOutput) {
    response.audit = auditOutput
  } else if (llmOutput) {
    response.narrative = llmOutput.narrative || llmOutput
  } else {
    // Fallback: return raw agent outputs
    response.agent_results = agentResults
  }

  res.json(response)

  // Save to local DB
  await updateAnalysisResult(log_id, response)

  console.log(`Pipeline finished: ${log_id} → ${finalStatus}`)
}

// ─── GET /pipeline/:logId/status — Poll Pipeline Progress ───────

router.get('/pipeline/:logId/status', async (req, res) => {
  const { logId } = req.params
  const SCM_URL = process.env.SCM_URL || 'http://localhost:3002'

  try {
    const runRes = await fetch(`${SCM_URL}/memory/pipeline-runs/${logId}`)
    if (!runRes.ok) {
      return res.status(404).json({ error: 'Pipeline run not found' })
    }
    const run = await runRes.json()

    const agentsRes = await fetch(`${SCM_URL}/memory/pipeline-runs/${logId}/agent-outputs`)
    const agents = agentsRes.ok ? (await agentsRes.json()).agent_outputs : []

    res.json({
      log_id: logId,
      status: run.status,
      created_at: run.created_at,
      completed_at: run.completed_at,
      agents_completed: agents.length,
    })
  } catch (err) {
    console.error('Status poll failed:', err.message)
    res.status(500).json({ error: err.message })
  }
})

// ─── GET /ecg/history — Recent Analyses ─────────────────────────

router.get('/ecg/history', async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 10, 100)

  // Try SCM first, fall back to local DB
  const SCM_URL = process.env.SCM_URL || 'http://localhost:3002'
  try {
    const scmRes = await fetch(`${SCM_URL}/memory/pipeline-runs?limit=${limit}`)
    if (scmRes.ok) {
      const data = await scmRes.json()
      const analyses = (data.pipeline_runs || []).map(r => ({
        log_id: r.log_id,
        status: r.status,
        created_at: r.created_at,
        completed_at: r.completed_at,
      }))
      return res.json({ analyses })
    }
  } catch {
    // Fallback to local neon DB
  }

  try {
    const analyses = await getRecentAnalyses(limit)
    return res.json({ analyses })
  } catch (err) {
    console.error('History fetch failed:', err.message)
    res.json({ analyses: [] })
  }
})

export default router
