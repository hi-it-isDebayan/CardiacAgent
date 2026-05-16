const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

export async function analyzeECG({ dat_url, hea_url, patient_note }) {
  const res = await fetch(`${API_URL}/ecg/predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ dat_url, hea_url, patient_note: patient_note || '' }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || err.message || `Server error: ${res.status}`)
  }

  return res.json()
}

export async function getRecentAnalyses(limit = 10) {
  const res = await fetch(`${API_URL}/ecg/history?limit=${limit}`)

  if (!res.ok) {
    throw new Error(`Failed to fetch history: ${res.status}`)
  }

  return res.json()
}
