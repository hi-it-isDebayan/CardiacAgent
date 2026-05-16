import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { initDb } from './db/neon.js'
import healthRoutes from './routes/health.js'
import ecgRoutes from './routes/ecg.js'

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors())
app.use(express.json({ limit: '1mb' }))

app.use(healthRoutes)
app.use(ecgRoutes)

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err)
  res.status(500).json({ error: 'Internal server error' })
})

async function start() {
  await initDb()

  app.listen(PORT, () => {
    console.log(`Smart Router running on http://localhost:${PORT}`)
    console.log(`ECG Agent URL: ${process.env.ECG_AGENT_URL || 'not configured (using mock)'}`)
  })
}

start()
