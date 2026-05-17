import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'
import { initDb } from './db/neon.js'
import healthRoutes from './routes/health.js'
import ecgRoutes from './routes/ecg.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
const PORT = process.env.PORT || 3001

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

// Serve uploaded files statically (for local agent access)
const uploadsDir = path.resolve(__dirname, '..', '..', '..', 'uploads')
app.use('/uploads', express.static(uploadsDir))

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
    console.log(`SCM URL: ${process.env.SCM_URL || 'http://localhost:3002'}`)
    console.log(`Local mode: ${process.env.LOCAL_MODE !== 'false'}`)
  })
}

start()
