import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { fuseRoutes } from './routes/fuse.js'

const app = express()
const PORT = parseInt(process.env.PORT, 10) || 8100

app.use(cors())
app.use(express.json({ limit: '50mb' }))

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'fusion-engine', timestamp: new Date().toISOString() })
})

app.use(fuseRoutes)

const server = app.listen(PORT, () => {
  console.log(`Fusion Engine running on http://localhost:${PORT}`)
})

server.on('error', (err) => {
  console.error('Fusion Engine failed to start:', err.message)
  process.exit(1)
})