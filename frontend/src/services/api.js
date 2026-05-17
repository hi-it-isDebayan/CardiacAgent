const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

export async function analyzeECG(formData) {
  const res = await fetch(`${API_URL}/ecg/predict`, {
    method: 'POST',
    body: formData,
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || err.message || `Server error: ${res.status}`)
  }

  return res.json()
}

export async function getRecentAnalyses(limit = 10) {
  const res = await fetch(`${API_URL}/ecg/history?limit=${limit}`)
  if (!res.ok) throw new Error(`Failed to fetch history: ${res.status}`)
  return res.json()
}

export async function getPipelineStatus(logId) {
  const res = await fetch(`${API_URL}/pipeline/${logId}/status`)
  if (!res.ok) return null
  return res.json()
}

const REPORT_URL = import.meta.env.VITE_REPORT_URL || 'http://localhost:8400'

export async function downloadPdf(logId, reportData) {
  const res = await fetch(`${REPORT_URL}/generate-pdf`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(reportData),
  })
  if (!res.ok) throw new Error('PDF download failed')
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${logId}.pdf`
  a.click()
  URL.revokeObjectURL(url)
}