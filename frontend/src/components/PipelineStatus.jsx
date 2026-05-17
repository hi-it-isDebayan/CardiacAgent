export default function PipelineStatus({ pipeline }) {
  if (!pipeline) return null

  const stages = [
    { key: 'agents_ran', label: 'Feature Extraction' },
    { key: 'fusion_completed', label: 'Fusion' },
    { key: 'llm_completed', label: 'LLM Narrative' },
    { key: 'audit_completed', label: 'Audit' },
    { key: 'report_completed', label: 'Report' },
  ]

  const agentCount = pipeline.agents_ran?.length || 0

  return (
    <div className="max-w-xl mx-auto mt-6">
      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <p className="text-xs text-slate-400 uppercase tracking-wide mb-3">Pipeline Progress</p>
        <div className="space-y-2">
          {stages.map((stage) => {
            const done = !!pipeline[stage.key] || (stage.key === 'agents_ran' && agentCount > 0)
            return (
              <div key={stage.key} className="flex items-center gap-3">
                <span className={`w-4 h-4 rounded-full flex-shrink-0 ${done ? 'bg-green-500' : 'bg-slate-200'}`}>
                  {done && (
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  )}
                </span>
                <span className={`text-sm ${done ? 'text-slate-700' : 'text-slate-400'}`}>
                  {stage.label}
                </span>
                {stage.key === 'agents_ran' && agentCount > 0 && (
                  <span className="text-xs text-slate-400">({agentCount} agent{agentCount > 1 ? 's' : ''})</span>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}