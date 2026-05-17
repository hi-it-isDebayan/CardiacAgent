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
      CREATE TABLE IF NOT EXISTS pipeline_runs (
        log_id          TEXT PRIMARY KEY,
        patient_note    TEXT DEFAULT '',
        status          VARCHAR(20) DEFAULT 'pending',
        created_at      TIMESTAMPTZ DEFAULT NOW(),
        completed_at    TIMESTAMPTZ
      )
    `

    await db`
      CREATE TABLE IF NOT EXISTS agent_outputs (
        id              SERIAL PRIMARY KEY,
        log_id          TEXT REFERENCES pipeline_runs(log_id),
        agent_id        TEXT NOT NULL,
        modality        TEXT NOT NULL,
        raw_json        JSONB NOT NULL,
        quality_index   REAL,
        completed_at    TIMESTAMPTZ DEFAULT NOW()
      )
    `

    await db`
      CREATE TABLE IF NOT EXISTS fusion_outputs (
        log_id          TEXT PRIMARY KEY REFERENCES pipeline_runs(log_id),
        fused_json      JSONB NOT NULL,
        completed_at    TIMESTAMPTZ DEFAULT NOW()
      )
    `

    await db`
      CREATE TABLE IF NOT EXISTS explainability_outputs (
        log_id          TEXT PRIMARY KEY REFERENCES pipeline_runs(log_id),
        narrative_json  JSONB NOT NULL,
        raw_data_hash   TEXT,
        completed_at    TIMESTAMPTZ DEFAULT NOW()
      )
    `

    await db`
      CREATE TABLE IF NOT EXISTS audit_outputs (
        log_id              TEXT PRIMARY KEY REFERENCES pipeline_runs(log_id),
        audit_status        VARCHAR(20) NOT NULL,
        validated_narrative JSONB,
        supplements_added   JSONB DEFAULT '[]'::jsonb,
        doctor_alert        JSONB,
        completed_at        TIMESTAMPTZ DEFAULT NOW()
      )
    `

    await db`
      CREATE TABLE IF NOT EXISTS doctor_reviews (
        id              SERIAL PRIMARY KEY,
        log_id          TEXT REFERENCES pipeline_runs(log_id),
        doctor_decision VARCHAR(20),
        reviewed_at     TIMESTAMPTZ DEFAULT NOW(),
        notes           TEXT
      )
    `

    await db`
      CREATE TABLE IF NOT EXISTS final_reports (
        log_id          TEXT PRIMARY KEY REFERENCES pipeline_runs(log_id),
        report_json     JSONB NOT NULL,
        status          VARCHAR(20) DEFAULT 'pending_review',
        created_at      TIMESTAMPTZ DEFAULT NOW()
      )
    `

    console.log('SCM DB initialized (all pipeline tables ready)')
  } catch (err) {
    console.error('Failed to initialize SCM DB:', err.message)
  }
}

// ─── Pipeline Runs ────────────────────────────────────────────────

export async function createPipelineRun({ log_id, patient_note }) {
  const db = getDb()
  if (!db) return null

  await db`
    INSERT INTO pipeline_runs (log_id, patient_note, status)
    VALUES (${log_id}, ${patient_note || ''}, 'pending')
    ON CONFLICT (log_id) DO NOTHING
  `
  return log_id
}

export async function getPipelineRun(log_id) {
  const db = getDb()
  if (!db) return null

  const [row] = await db`
    SELECT * FROM pipeline_runs WHERE log_id = ${log_id}
  `
  return row || null
}

export async function listPipelineRuns({ status, limit = 20 } = {}) {
  const db = getDb()
  if (!db) return []

  let rows
  if (status) {
    rows = await db`
      SELECT * FROM pipeline_runs
      WHERE status = ${status}
      ORDER BY created_at DESC
      LIMIT ${limit}
    `
  } else {
    rows = await db`
      SELECT * FROM pipeline_runs
      ORDER BY created_at DESC
      LIMIT ${limit}
    `
  }
  return rows
}

export async function updatePipelineStatus(log_id, status) {
  const db = getDb()
  if (!db) return

  const completedAt = status === 'completed' || status === 'doctor_review' || status === 'manual_override'
    ? new Date().toISOString()
    : null

  if (completedAt) {
    await db`
      UPDATE pipeline_runs SET status = ${status}, completed_at = ${completedAt}
      WHERE log_id = ${log_id}
    `
  } else {
    await db`
      UPDATE pipeline_runs SET status = ${status}
      WHERE log_id = ${log_id}
    `
  }
}

// ─── Agent Outputs ────────────────────────────────────────────────

export async function insertAgentOutput({ log_id, agent_id, modality, raw_json, quality_index }) {
  const db = getDb()
  if (!db) return null

  const [row] = await db`
    INSERT INTO agent_outputs (log_id, agent_id, modality, raw_json, quality_index)
    VALUES (${log_id}, ${agent_id}, ${modality}, ${raw_json}, ${quality_index ?? null})
    RETURNING id
  `
  return row?.id || null
}

export async function getAgentOutputs(log_id) {
  const db = getDb()
  if (!db) return []

  const rows = await db`
    SELECT * FROM agent_outputs
    WHERE log_id = ${log_id}
    ORDER BY completed_at ASC
  `
  return rows
}

export async function getAgentOutputByAgentId(log_id, agent_id) {
  const db = getDb()
  if (!db) return null

  const [row] = await db`
    SELECT * FROM agent_outputs
    WHERE log_id = ${log_id} AND agent_id = ${agent_id}
    ORDER BY completed_at DESC
    LIMIT 1
  `
  return row || null
}

// ─── Fusion Outputs ───────────────────────────────────────────────

export async function upsertFusionOutput(log_id, fused_json) {
  const db = getDb()
  if (!db) return

  await db`
    INSERT INTO fusion_outputs (log_id, fused_json)
    VALUES (${log_id}, ${fused_json})
    ON CONFLICT (log_id) DO UPDATE SET fused_json = ${fused_json}, completed_at = NOW()
  `
}

export async function getFusionOutput(log_id) {
  const db = getDb()
  if (!db) return null

  const [row] = await db`
    SELECT * FROM fusion_outputs WHERE log_id = ${log_id}
  `
  return row || null
}

// ─── Explainability Outputs ───────────────────────────────────────

export async function upsertExplainabilityOutput(log_id, narrative_json, raw_data_hash) {
  const db = getDb()
  if (!db) return

  await db`
    INSERT INTO explainability_outputs (log_id, narrative_json, raw_data_hash)
    VALUES (${log_id}, ${narrative_json}, ${raw_data_hash || null})
    ON CONFLICT (log_id) DO UPDATE SET
      narrative_json = ${narrative_json},
      raw_data_hash = ${raw_data_hash || null},
      completed_at = NOW()
  `
}

export async function getExplainabilityOutput(log_id) {
  const db = getDb()
  if (!db) return null

  const [row] = await db`
    SELECT * FROM explainability_outputs WHERE log_id = ${log_id}
  `
  return row || null
}

// ─── Audit Outputs ────────────────────────────────────────────────

export async function upsertAuditOutput(log_id, { audit_status, validated_narrative, supplements_added, doctor_alert }) {
  const db = getDb()
  if (!db) return

  const docAlert = doctor_alert || null

  await db`
    INSERT INTO audit_outputs (log_id, audit_status, validated_narrative, supplements_added, doctor_alert)
    VALUES (${log_id}, ${audit_status}, ${validated_narrative}, ${supplements_added || []}, ${docAlert})
    ON CONFLICT (log_id) DO UPDATE SET
      audit_status = ${audit_status},
      validated_narrative = ${validated_narrative},
      supplements_added = ${supplements_added || []},
      doctor_alert = ${docAlert},
      completed_at = NOW()
  `
}

export async function getAuditOutput(log_id) {
  const db = getDb()
  if (!db) return null

  const [row] = await db`
    SELECT * FROM audit_outputs WHERE log_id = ${log_id}
  `
  return row || null
}

// ─── Doctor Reviews ───────────────────────────────────────────────

export async function insertDoctorReview({ log_id, doctor_decision, notes }) {
  const db = getDb()
  if (!db) return null

  const [row] = await db`
    INSERT INTO doctor_reviews (log_id, doctor_decision, notes)
    VALUES (${log_id}, ${doctor_decision}, ${notes || null})
    RETURNING id
  `
  return row?.id || null
}

export async function getDoctorReviews(log_id) {
  const db = getDb()
  if (!db) return []

  const rows = await db`
    SELECT * FROM doctor_reviews
    WHERE log_id = ${log_id}
    ORDER BY reviewed_at DESC
  `
  return rows
}

// ─── Final Reports ────────────────────────────────────────────────

export async function upsertFinalReport(log_id, report_json, status) {
  const db = getDb()
  if (!db) return

  await db`
    INSERT INTO final_reports (log_id, report_json, status)
    VALUES (${log_id}, ${report_json}, ${status || 'pending_review'})
    ON CONFLICT (log_id) DO UPDATE SET
      report_json = ${report_json},
      status = ${status || 'pending_review'},
      created_at = NOW()
  `
}

export async function getFinalReport(log_id) {
  const db = getDb()
  if (!db) return null

  const [row] = await db`
    SELECT * FROM final_reports WHERE log_id = ${log_id}
  `
  return row || null
}
