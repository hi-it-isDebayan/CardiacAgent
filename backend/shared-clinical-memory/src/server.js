import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { initDb } from './db/neon.js'
import memoryRoutes from './routes/memory.js'

const app = express()
const PORT = process.env.PORT || 3002

app.use(cors())
app.use(express.json({ limit: '10mb' }))

app.use('/memory', memoryRoutes)

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'shared-clinical-memory',
    timestamp: new Date().toISOString(),
  })
})

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err)
  res.status(500).json({ error: 'Internal server error' })
})

async function start() {
  await initDb()

  app.listen(PORT, () => {
    console.log(`Shared Clinical Memory running on http://localhost:${PORT}`)
  })
}

start()
