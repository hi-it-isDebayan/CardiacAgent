import { useState } from 'react'

export default function ResultCard({ result }) {
  const [showJson, setShowJson] = useState(false)
  const [copied, setCopied] = useState(false)

  const isAbnormal = result.clinical_prediction?.status === 'Abnormal'
  const confidence = result.clinical_prediction?.confidence_score ?? 0
  const sqi = result.signal_metrics?.signal_quality_index ?? 0

  const handleCopyLogId = async () => {
    try {
      await navigator.clipboard.writeText(result.log_id)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // fallback
    }
  }

  const confidencePct = (confidence * 100).toFixed(1)
  const sqiPct = (sqi * 100).toFixed(0)

  return (
    <section className="max-w-xl mx-auto mt-8">
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <span
            className={`inline-block px-4 py-1.5 rounded-full text-sm font-bold ${
              isAbnormal
                ? 'bg-red-100 text-red-800'
                : 'bg-green-100 text-green-800'
            }`}
          >
            {result.clinical_prediction?.status || 'Unknown'}
          </span>
          <span className="text-sm text-slate-500">{confidencePct}% confidence</span>
        </div>

        <div className="mb-4">
          <p className="text-xs text-slate-400 uppercase tracking-wide mb-1">Primary Finding</p>
          <p className="text-xl font-semibold text-slate-800">
            {result.clinical_prediction?.primary_finding || 'N/A'}
          </p>
        </div>

        <div className="space-y-2 mb-4">
          <div>
            <div className="flex justify-between text-xs text-slate-500 mb-1">
              <span>Confidence</span>
              <span>{confidencePct}%</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  isAbnormal ? 'bg-red-500' : 'bg-green-500'
                }`}
                style={{ width: `${confidencePct}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs text-slate-500 mb-1">
              <span>Signal Quality</span>
              <span>{sqiPct}%</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 rounded-full transition-all"
                style={{ width: `${sqiPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
          <div className="flex items-center gap-2">
            <code className="text-xs bg-slate-100 px-2 py-1 rounded text-slate-600 font-mono">
              {result.log_id}
            </code>
            <button
              onClick={handleCopyLogId}
              className="text-xs text-slate-500 hover:text-slate-800 transition"
            >
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowJson(!showJson)}
              className="text-xs text-slate-500 underline hover:text-slate-800 transition"
            >
              {showJson ? 'Hide JSON' : 'View JSON'}
            </button>
            <button
              onClick={() => window.print()}
              className="text-xs text-slate-500 underline hover:text-slate-800 transition"
            >
              Print
            </button>
          </div>
        </div>

        {result.signal_metrics?.noise_baseline_removed && (
          <p className="text-xs text-slate-400 mt-3">
            Baseline wander removed · Powerline filtered
          </p>
        )}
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
