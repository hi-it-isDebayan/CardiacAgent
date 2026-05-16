export default function LoadingOverlay() {
  return (
    <div className="max-w-xl mx-auto mt-8 p-8 text-center">
      <div className="animate-spin w-10 h-10 border-4 border-slate-300 border-t-slate-800 rounded-full mx-auto" />
      <p className="mt-4 text-slate-600 text-lg">Analyzing ECG...</p>
      <p className="text-slate-400 text-sm mt-1">Processing 12-lead signal</p>
    </div>
  )
}
