import { neon } from '@neondatabase/serverless'

let sql = null

export function getDb() {
  if (!sql) {
    const url = process.env.NEON_DATABASE_URL
    if (!url) {
      console.warn('NEON_DATABASE_URL not set — DB features disabled')
      return null
    }
    sql = neon(url)
  }
  return sql
}

export async function initDb() {
  const db = getDb()
  if (!db) return

  try {
    await db`
      CREATE TABLE IF NOT EXISTS ecg_analyses (
        log_id          TEXT PRIMARY KEY,
        patient_note    TEXT DEFAULT '',
        dat_url         TEXT NOT NULL,
        hea_url         TEXT NOT NULL,
        status          VARCHAR(20) DEFAULT 'pending',
        confidence      REAL,
        primary_finding TEXT,
        signal_quality  REAL,
        raw_json        JSONB,
        created_at      TIMESTAMPTZ DEFAULT NOW()
      )
    `
    console.log('Neon DB initialized (ecg_analyses table ready)')
  } catch (err) {
    console.error('Failed to initialize DB:', err.message)
  }
}

export async function insertPendingAnalysis({ log_id, dat_url, hea_url, patient_note }) {
  const db = getDb()
  if (!db) return null

  await db`
    INSERT INTO ecg_analyses (log_id, dat_url, hea_url, patient_note, status)
    VALUES (${log_id}, ${dat_url}, ${hea_url}, ${patient_note}, 'pending')
    ON CONFLICT (log_id) DO NOTHING
  `
  return log_id
}

export async function updateAnalysisResult(log_id, result) {
  const db = getDb()
  if (!db) return

  const { clinical_prediction, signal_metrics } = result

  await db`
    UPDATE ecg_analyses SET
      status = ${clinical_prediction?.status || 'completed'},
      confidence = ${clinical_prediction?.confidence_score ?? null},
      primary_finding = ${clinical_prediction?.primary_finding || null},
      signal_quality = ${signal_metrics?.signal_quality_index ?? null},
      raw_json = ${JSON.stringify(result)}::jsonb
    WHERE log_id = ${log_id}
  `
}

export async function getRecentAnalyses(limit = 10) {
  const db = getDb()
  if (!db) return []

  const rows = await db`
    SELECT log_id, status, confidence, primary_finding, created_at
    FROM ecg_analyses
    ORDER BY created_at DESC
    LIMIT ${limit}
  `

  return rows.map(r => ({
    log_id: r.log_id,
    status: r.status,
    confidence_score: r.confidence,
    primary_finding: r.primary_finding,
    created_at: r.created_at,
  }))
}
