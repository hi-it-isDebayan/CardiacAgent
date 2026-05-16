import { useState, useEffect, useCallback } from 'react'
import Header from './components/Header'
import UploadZone from './components/UploadZone'
import LoadingOverlay from './components/LoadingOverlay'
import ResultCard from './components/ResultCard'
import RecentTable from './components/RecentTable'
import { getRecentAnalyses } from './services/api'

export default function App() {
  const [analysisResult, setAnalysisResult] = useState(null)
  const [recentAnalyses, setRecentAnalyses] = useState([])
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [error, setError] = useState(null)

  const fetchHistory = useCallback(async () => {
    try {
      const data = await getRecentAnalyses(10)
      setRecentAnalyses(data.analyses || [])
    } catch {
      // history is optional — don't block the UI
    }
  }, [])

  useEffect(() => {
    fetchHistory()
  }, [fetchHistory])

  const handleAnalysisStart = () => {
    setIsAnalyzing(true)
    setAnalysisResult(null)
    setError(null)
  }

  const handleAnalysisComplete = (result) => {
    setIsAnalyzing(false)
    setAnalysisResult(result)
    fetchHistory()
    setTimeout(() => {
      document.getElementById('result-section')?.scrollIntoView({ behavior: 'smooth' })
    }, 100)
  }

  const handleError = (msg) => {
    setIsAnalyzing(false)
    setError(msg)
  }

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
          <button
            onClick={() => setError(null)}
            className="ml-3 underline text-red-600 hover:text-red-800"
          >
            Dismiss
          </button>
        </div>
      )}

      {analysisResult && (
        <div id="result-section">
          <ResultCard result={analysisResult} />
        </div>
      )}

      <RecentTable analyses={recentAnalyses} />
    </div>
  )
}
