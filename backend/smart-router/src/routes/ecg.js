import { Router } from 'express'
import { generateLogId } from '../utils/logId.js'
import {
  insertPendingAnalysis,
  updateAnalysisResult,
  getRecentAnalyses,
} from '../db/neon.js'

const router = Router()

router.post('/ecg/predict', async (req, res) => {
  const { dat_url, hea_url, patient_note } = req.body

  if (!dat_url || !hea_url) {
    return res.status(400).json({
      error: 'Both dat_url and hea_url are required.',
    })
  }

  const log_id = generateLogId()

  // Store in Neon immediately
  try {
    await insertPendingAnalysis({ log_id, dat_url, hea_url, patient_note })
  } catch (dbErr) {
    console.warn('DB insert failed (non-fatal):', dbErr.message)
  }

  // Forward to ECG agent
  const agentUrl = process.env.ECG_AGENT_URL

  if (!agentUrl) {
    // No agent configured — return mock placeholder
    const mockResult = {
      log_id,
      metadata: {
        agent_id: 'electrician_v1',
        modality: 'ecg_12_lead',
        artifact_reference: `logs/raw/ecg_${log_id.slice(4)}.json`,
      },
      clinical_prediction: {
        status: 'pending',
        confidence_score: 0,
        primary_finding: null,
      },
      signal_metrics: {
        signal_quality_index: 0,
        noise_baseline_removed: false,
      },
      timestamp: new Date().toISOString(),
    }

    try {
      await updateAnalysisResult(log_id, mockResult)
    } catch (_) {}

    return res.json(mockResult)
  }

  try {
    const agentRes = await fetch(`${agentUrl}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ log_id, dat_url, hea_url, patient_note: patient_note || '' }),
      signal: AbortSignal.timeout(120000),
    })

    if (!agentRes.ok) {
      throw new Error(`Agent returned ${agentRes.status}`)
    }

    const result = await agentRes.json()
    result.log_id = log_id
    result.timestamp = new Date().toISOString()

    // Persist result
    try {
      await updateAnalysisResult(log_id, result)
    } catch (_) {}

    res.json(result)
  } catch (err) {
    console.error('Agent connection failed:', err.message)

    const fallbackResult = {
      log_id,
      metadata: {
        agent_id: 'electrician_v1',
        modality: 'ecg_12_lead',
        artifact_reference: `logs/raw/ecg_${log_id.slice(4)}.json`,
      },
      clinical_prediction: {
        status: 'unavailable',
        confidence_score: 0,
        primary_finding: null,
        error: `Agent unavailable: ${err.message}`,
      },
      signal_metrics: {
        signal_quality_index: 0,
        noise_baseline_removed: false,
      },
      timestamp: new Date().toISOString(),
    }

    try {
      await updateAnalysisResult(log_id, fallbackResult)
    } catch (_) {}

    res.status(503).json(fallbackResult)
  }
})

router.get('/ecg/history', async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 10, 100)

  try {
    const analyses = await getRecentAnalyses(limit)
    res.json({ analyses })
  } catch (err) {
    console.error('History fetch failed:', err.message)
    res.json({ analyses: [] })
  }
})

export default router
