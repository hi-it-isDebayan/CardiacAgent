import { useState } from 'react'
import { downloadPdf } from '../services/api'

export default function ResultCard({ result }) {
  const [showJson, setShowJson] = useState(false)
  const [copied, setCopied] = useState(false)

  const status = result.status || 'pending'
  const pipeline = result.pipeline || {}
  const report = result.report || {}
  const audit = result.audit || report.audit || {}
  const narrative = report.validated_narrative || result.narrative || {}
  const quality = report.quality_summary || {}
  const fused = report.fused_output || {}
  const agentResults = result.agent_results || []

  const handleCopyLogId = async () => {
    try {
      await navigator.clipboard.writeText(result.log_id)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* */ }
  }

  const handleDownloadPdf = () => {
    downloadPdf(result.log_id, {
      log_id: result.log_id,
      patient_metadata: report.patient_metadata || {},
      agent_raw: report.agent_raw || {},
      fused_output: fused,
      validated_narrative: narrative,
      audit,
      created_at: report.created_at,
    })
  }

  const statusColor = {
    completed: 'bg-green-100 text-green-800',
    doctor_review: 'bg-yellow-100 text-yellow-800',
    unavailable: 'bg-red-100 text-red-800',
    pending: 'bg-slate-100 text-slate-600',
  }

  return (
    <section className="max-w-xl mx-auto mt-8" id="result-section">
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <span className={`inline-block px-4 py-1.5 rounded-full text-sm font-bold ${statusColor[status] || statusColor.pending}`}>
            {status === 'doctor_review' ? 'Review Needed' : status.charAt(0).toUpperCase() + status.slice(1)}
          </span>
          {audit.audit_status === 'needs_doctor' && (
            <span className="text-xs bg-red-50 text-red-600 px-2 py-1 rounded">Flagged for review</span>
          )}
        </div>

        {narrative.findings?.length > 0 && (
          <div className="mb-4">
            <p className="text-xs text-slate-400 uppercase tracking-wide mb-1">Findings</p>
            <ul className="list-disc list-inside text-sm text-slate-700 space-y-1">
              {narrative.findings.map((f, i) => (
                <li key={i}>{typeof f === 'string' ? f : JSON.stringify(f)}</li>
              ))}
            </ul>
          </div>
        )}

        {narrative.impressions?.length > 0 && (
          <div className="mb-4">
            <p className="text-xs text-slate-400 uppercase tracking-wide mb-1">Impressions</p>
            <ul className="list-disc list-inside text-sm text-slate-700 space-y-1">
              {narrative.impressions.map((f, i) => (
                <li key={i}>{typeof f === 'string' ? f : JSON.stringify(f)}</li>
              ))}
            </ul>
          </div>
        )}

        {narrative.recommendations?.length > 0 && (
          <div className="mb-4">
            <p className="text-xs text-slate-400 uppercase tracking-wide mb-1">Recommendations</p>
            <ul className="list-disc list-inside text-sm text-slate-700 space-y-1">
              {narrative.recommendations.map((f, i) => (
                <li key={i}>{typeof f === 'string' ? f : JSON.stringify(f)}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="space-y-2 mb-4">
          {quality.average_quality_index != null && (
            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Quality Index</span>
                <span>{(quality.average_quality_index * 100).toFixed(0)}%</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    quality.average_quality_index >= 0.7 ? 'bg-green-500' : 'bg-yellow-500'
                  }`}
                  style={{ width: `${(quality.average_quality_index * 100).toFixed(0)}%` }}
                />
              </div>
            </div>
          )}
          {fused.confidence_scores?.overall != null && (
            <div>
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>Confidence</span>
                <span>{(fused.confidence_scores.overall * 100).toFixed(0)}%</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 rounded-full transition-all"
                  style={{ width: `${(fused.confidence_scores.overall * 100).toFixed(0)}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
          <div className="flex items-center gap-2">
            <code className="text-xs bg-slate-100 px-2 py-1 rounded text-slate-600 font-mono">
              {result.log_id}
            </code>
            <button onClick={handleCopyLogId} className="text-xs text-slate-500 hover:text-slate-800 transition">
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
          <div className="flex gap-2">
            {status === 'completed' && (
              <button onClick={handleDownloadPdf} className="text-xs text-slate-500 underline hover:text-slate-800 transition">
                Download PDF
              </button>
            )}
            <button onClick={() => setShowJson(!showJson)} className="text-xs text-slate-500 underline hover:text-slate-800 transition">
              {showJson ? 'Hide JSON' : 'View JSON'}
            </button>
          </div>
        </div>
      </div>

      {showJson && (
        <div className="mt-4 bg-slate-900 rounded-xl p-4 overflow-x-auto">
          <pre className="text-xs text-green-400 font-mono leading-relaxed whitespace-pre-wrap">
            {JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}
    </section>
  )
}