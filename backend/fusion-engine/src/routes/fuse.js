import { Router } from 'express'
import { mergeAgentOutputs } from '../lib/merger.js'

const router = Router()

router.post('/fuse', async (req, res) => {
  const { log_id, patient_metadata, agent_outputs, available_agents } = req.body

  if (!agent_outputs || !Array.isArray(agent_outputs) || agent_outputs.length === 0) {
    return res.status(400).json({ error: 'agent_outputs array is required and must not be empty' })
  }

  try {
    const fused = mergeAgentOutputs({
      log_id,
      patient_metadata,
      agent_outputs,
      available_agents: available_agents || [],
    })

    res.json(fused)
  } catch (err) {
    console.error('Fusion error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

export { router as fuseRoutes }