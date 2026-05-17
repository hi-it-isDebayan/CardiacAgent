export default function DoctorReviewModal({ alert, onClose }) {
  if (!alert) return null

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-xl">
        <div className="flex items-center gap-3 mb-4">
          <span className="w-3 h-3 bg-red-500 rounded-full" />
          <h2 className="text-lg font-bold text-slate-800">Doctor Review Required</h2>
        </div>

        <div className="space-y-3 text-sm">
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <p className="font-medium text-red-800">Low Quality Index Detected</p>
            <p className="text-red-600 mt-1">{alert.reasoning}</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-50 rounded-lg p-3">
              <p className="text-xs text-slate-400 uppercase">Agent</p>
              <p className="font-mono text-sm">{alert.agent_id}</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-3">
              <p className="text-xs text-slate-400 uppercase">Quality Index</p>
              <p className="text-sm font-bold text-red-600">{alert.quality_index?.toFixed(2)}</p>
            </div>
          </div>

          {alert.extracted_features && Object.keys(alert.extracted_features).length > 0 && (
            <div>
              <p className="text-xs text-slate-400 uppercase mb-1">Extracted Features</p>
              <div className="bg-slate-50 rounded-lg p-3 max-h-36 overflow-y-auto">
                {Object.entries(alert.extracted_features).map(([k, v]) => (
                  <div key={k} className="flex justify-between text-xs py-0.5">
                    <span className="text-slate-500 font-mono">{k}</span>
                    <span className="text-slate-800 font-medium">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 flex gap-3">
          <button
            onClick={() => onClose('confirmed')}
            className="flex-1 py-2.5 bg-slate-800 text-white rounded-lg text-sm font-medium hover:bg-slate-700 transition"
          >
            Confirm Severity
          </button>
          <button
            onClick={() => onClose('rejected')}
            className="flex-1 py-2.5 border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition"
          >
            Reject & Review
          </button>
        </div>
      </div>
    </div>
  )
}