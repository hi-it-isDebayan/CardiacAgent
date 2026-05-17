export default function RecentTable({ analyses }) {
  if (!analyses || analyses.length === 0) {
    return (
      <section className="max-w-xl mx-auto mt-10">
        <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-3">
          Recent Analyses
        </h2>
        <p className="text-sm text-slate-400">No previous analyses found.</p>
      </section>
    )
  }

  const timeAgo = (dateStr) => {
    const diff = Date.now() - new Date(dateStr).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return 'just now'
    if (mins < 60) return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`
    return `${Math.floor(hrs / 24)}d ago`
  }

  const statusStyle = (status) => {
    const s = (status || '').toLowerCase()
    if (s === 'completed') return 'bg-green-100 text-green-700'
    if (s === 'doctor_review') return 'bg-yellow-100 text-yellow-700'
    if (s === 'unavailable') return 'bg-red-100 text-red-700'
    if (s === 'running') return 'bg-blue-100 text-blue-700'
    return 'bg-slate-100 text-slate-500'
  }

  return (
    <section className="max-w-xl mx-auto mt-10">
      <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-3">
        Recent Analyses
      </h2>
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-left text-slate-400 text-xs uppercase">
              <th className="py-3 px-4 font-medium">Log ID</th>
              <th className="py-3 px-4 font-medium">Status</th>
              <th className="py-3 px-4 font-medium">Finding</th>
              <th className="py-3 px-4 font-medium text-right">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {analyses.map((a) => (
              <tr key={a.log_id} className="hover:bg-slate-50 transition">
                <td className="py-3 px-4 font-mono text-xs text-slate-600">
                  {a.log_id?.length > 12 ? a.log_id.slice(0, 8) + '…' : a.log_id}
                </td>
                <td className="py-3 px-4">
                  <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${statusStyle(a.status)}`}>
                    {a.status || 'Pending'}
                  </span>
                </td>
                <td className="py-3 px-4 text-slate-600">
                  {a.primary_finding || '—'}
                </td>
                <td className="py-3 px-4 text-right text-slate-400">
                  {timeAgo(a.created_at)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}