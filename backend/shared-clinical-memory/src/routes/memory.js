import { Router } from 'express'
import {
  createPipelineRun,
  getPipelineRun,
  listPipelineRuns,
  updatePipelineStatus,
  insertAgentOutput,
  getAgentOutputs,
  getAgentOutputByAgentId,
  upsertFusionOutput,
  getFusionOutput,
  upsertExplainabilityOutput,
  getExplainabilityOutput,
  upsertAuditOutput,
  getAuditOutput,
  insertDoctorReview,
  getDoctorReviews,
  upsertFinalReport,
  getFinalReport,
} from '../db/neon.js'

const router = Router()

// ─── Pipeline Runs ────────────────────────────────────────────────

router.post('/pipeline-runs', async (req, res) => {
  try {
    const { log_id, patient_note } = req.body
    if (!log_id) return res.status(400).json({ error: 'log_id is required' })

    await createPipelineRun({ log_id, patient_note })
    res.status(201).json({ log_id, status: 'pending' })
  } catch (err) {
    console.error('POST /pipeline-runs error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

router.get('/pipeline-runs/:logId', async (req, res) => {
  try {
    const run = await getPipelineRun(req.params.logId)
    if (!run) return res.status(404).json({ error: 'Pipeline run not found' })
    res.json(run)
  } catch (err) {
    console.error('GET /pipeline-runs/:logId error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

router.get('/pipeline-runs', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20
    const status = req.query.status || null
    const runs = await listPipelineRuns({ status, limit })
    res.json({ pipeline_runs: runs })
  } catch (err) {
    console.error('GET /pipeline-runs error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

router.patch('/pipeline-runs/:logId', async (req, res) => {
  try {
    const { status } = req.body
    if (!status) return res.status(400).json({ error: 'status is required' })

    await updatePipelineStatus(req.params.logId, status)
    res.json({ log_id: req.params.logId, status })
  } catch (err) {
    console.error('PATCH /pipeline-runs/:logId error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

// ─── Agent Outputs ────────────────────────────────────────────────

router.post('/pipeline-runs/:logId/agent-outputs', async (req, res) => {
  try {
    const { agent_id, modality, raw_json, quality_index } = req.body
    if (!agent_id) return res.status(400).json({ error: 'agent_id is required' })

    const id = await insertAgentOutput({
      log_id: req.params.logId,
      agent_id,
      modality,
      raw_json,
      quality_index,
    })

    res.status(201).json({ id, log_id: req.params.logId, agent_id })
  } catch (err) {
    console.error('POST /agent-outputs error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

router.get('/pipeline-runs/:logId/agent-outputs', async (req, res) => {
  try {
    const outputs = await getAgentOutputs(req.params.logId)
    res.json({ agent_outputs: outputs })
  } catch (err) {
    console.error('GET /agent-outputs error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

router.get('/pipeline-runs/:logId/agent-outputs/:agentId', async (req, res) => {
  try {
    const output = await getAgentOutputByAgentId(req.params.logId, req.params.agentId)
    if (!output) return res.status(404).json({ error: 'Agent output not found' })
    res.json(output)
  } catch (err) {
    console.error('GET /agent-outputs/:agentId error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

// ─── Fusion Outputs ───────────────────────────────────────────────

router.put('/pipeline-runs/:logId/fusion', async (req, res) => {
  try {
    const { fused_json } = req.body
    if (!fused_json) return res.status(400).json({ error: 'fused_json is required' })

    await upsertFusionOutput(req.params.logId, fused_json)
    res.json({ log_id: req.params.logId, status: 'stored' })
  } catch (err) {
    console.error('PUT /fusion error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

router.get('/pipeline-runs/:logId/fusion', async (req, res) => {
  try {
    const output = await getFusionOutput(req.params.logId)
    if (!output) return res.status(404).json({ error: 'Fusion output not found' })
    res.json(output)
  } catch (err) {
    console.error('GET /fusion error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

// ─── Explainability Outputs ───────────────────────────────────────

router.put('/pipeline-runs/:logId/explainability', async (req, res) => {
  try {
    const { narrative_json, raw_data_hash } = req.body
    if (!narrative_json) return res.status(400).json({ error: 'narrative_json is required' })

    await upsertExplainabilityOutput(req.params.logId, narrative_json, raw_data_hash)
    res.json({ log_id: req.params.logId, status: 'stored' })
  } catch (err) {
    console.error('PUT /explainability error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

router.get('/pipeline-runs/:logId/explainability', async (req, res) => {
  try {
    const output = await getExplainabilityOutput(req.params.logId)
    if (!output) return res.status(404).json({ error: 'Explainability output not found' })
    res.json(output)
  } catch (err) {
    console.error('GET /explainability error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

// ─── Audit Outputs ────────────────────────────────────────────────

router.put('/pipeline-runs/:logId/audit', async (req, res) => {
  try {
    const { audit_status, validated_narrative, supplements_added, doctor_alert } = req.body
    if (!audit_status) return res.status(400).json({ error: 'audit_status is required' })

    await upsertAuditOutput(req.params.logId, {
      audit_status,
      validated_narrative,
      supplements_added,
      doctor_alert,
    })

    res.json({ log_id: req.params.logId, audit_status })
  } catch (err) {
    console.error('PUT /audit error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

router.get('/pipeline-runs/:logId/audit', async (req, res) => {
  try {
    const output = await getAuditOutput(req.params.logId)
    if (!output) return res.status(404).json({ error: 'Audit output not found' })
    res.json(output)
  } catch (err) {
    console.error('GET /audit error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

// ─── Doctor Reviews ───────────────────────────────────────────────

router.post('/pipeline-runs/:logId/doctor-reviews', async (req, res) => {
  try {
    const { doctor_decision, notes } = req.body
    if (!doctor_decision) return res.status(400).json({ error: 'doctor_decision is required' })

    const id = await insertDoctorReview({
      log_id: req.params.logId,
      doctor_decision,
      notes,
    })

    res.status(201).json({ id, log_id: req.params.logId, doctor_decision })
  } catch (err) {
    console.error('POST /doctor-reviews error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

router.get('/pipeline-runs/:logId/doctor-reviews', async (req, res) => {
  try {
    const reviews = await getDoctorReviews(req.params.logId)
    res.json({ doctor_reviews: reviews })
  } catch (err) {
    console.error('GET /doctor-reviews error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

// ─── Final Reports ────────────────────────────────────────────────

router.put('/pipeline-runs/:logId/final-report', async (req, res) => {
  try {
    const { report_json, status } = req.body
    if (!report_json) return res.status(400).json({ error: 'report_json is required' })

    await upsertFinalReport(req.params.logId, report_json, status)
    res.json({ log_id: req.params.logId, status: status || 'pending_review' })
  } catch (err) {
    console.error('PUT /final-report error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

router.get('/pipeline-runs/:logId/final-report', async (req, res) => {
  try {
    const report = await getFinalReport(req.params.logId)
    if (!report) return res.status(404).json({ error: 'Final report not found' })
    res.json(report)
  } catch (err) {
    console.error('GET /final-report error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

export default router
