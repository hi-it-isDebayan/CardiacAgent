import { useState, useEffect, useCallback } from 'react'
import Header from './components/Header'
import UploadZone from './components/UploadZone'
import LoadingOverlay from './components/LoadingOverlay'
import PipelineStatus from './components/PipelineStatus'
import ResultCard from './components/ResultCard'
import RecentTable from './components/RecentTable'
import DoctorReviewModal from './components/DoctorReviewModal'
import { getRecentAnalyses } from './services/api'

export default function App() {
  const [analysisResult, setAnalysisResult] = useState(null)
  const [recentAnalyses, setRecentAnalyses] = useState([])
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [error, setError] = useState(null)
  const [doctorAlert, setDoctorAlert] = useState(null)

  const fetchHistory = useCallback(async () => {
    try {
      const data = await getRecentAnalyses(10)
      setRecentAnalyses(data.analyses || [])
    } catch { /* */ }
  }, [])

  useEffect(() => { fetchHistory() }, [fetchHistory])

  const handleAnalysisStart = () => {
    setIsAnalyzing(true)
    setAnalysisResult(null)
    setError(null)
    setDoctorAlert(null)
  }

  const handleAnalysisComplete = (result) => {
    setIsAnalyzing(false)
    setAnalysisResult(result)

    const audit = result.audit || result.report?.audit || {}
    if (audit.doctor_alert) {
      setDoctorAlert(audit.doctor_alert)
    }

    fetchHistory()
    setTimeout(() => {
      document.getElementById('result-section')?.scrollIntoView({ behavior: 'smooth' })
    }, 100)
  }

  const handleError = (msg) => {
    setIsAnalyzing(false)
    setError(msg)
  }

  const handleDoctorReview = (decision) => {
    setDoctorAlert(null)
    if (decision === 'confirmed') {
      setAnalysisResult((prev) => ({
        ...prev,
        doctor_review: { required: true, reviewed_at: new Date().toISOString(), decision: 'confirmed' },
      }))
    }
  }

  const pipeline = analysisResult?.pipeline
  const needsReview = analysisResult?.status === 'doctor_review' || doctorAlert

  return (
    <div className="min-h-screen pb-12">
      <Header />

      <UploadZone
        onAnalysisStart={handleAnalysisStart}
        onAnalysisComplete={handleAnalysisComplete}
        onError={handleError}
      />

      {isAnalyzing && <LoadingOverlay />}

      {error && (
        <div className="max-w-xl mx-auto mt-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
          {error}
          <button onClick={() => setError(null)} className="ml-3 underline text-red-600 hover:text-red-800">Dismiss</button>
        </div>
      )}

      {analysisResult && pipeline && <PipelineStatus pipeline={pipeline} />}

      {analysisResult && !isAnalyzing && (
        <div id="result-section">
          <ResultCard result={analysisResult} />
        </div>
      )}

      {needsReview && (
        <div className="max-w-xl mx-auto mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-700 text-center">
          This report requires doctor review before finalization.
        </div>
      )}

      {doctorAlert && (
        <DoctorReviewModal alert={doctorAlert} onClose={handleDoctorReview} />
      )}

      <RecentTable analyses={recentAnalyses} />
    </div>
  )
}