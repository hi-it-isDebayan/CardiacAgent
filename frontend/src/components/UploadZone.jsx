import { useCallback, useState } from 'react'
import { validateECGFiles } from '../utils/validation'
import { uploadECGFiles } from '../lib/blob'
import { analyzeECG } from '../services/api'

export default function UploadZone({ onAnalysisStart, onAnalysisComplete, onError }) {
  const [draggedFiles, setDraggedFiles] = useState(null)
  const [validPair, setValidPair] = useState(null)
  const [validationError, setValidationError] = useState('')
  const [patientNote, setPatientNote] = useState('')
  const [isUploading, setIsUploading] = useState(false)

  const handleFiles = useCallback((files) => {
    setDraggedFiles(files)
    const result = validateECGFiles(files)
    if (result.valid) {
      setValidPair(result)
      setValidationError('')
    } else {
      setValidPair(null)
      setValidationError(result.message)
    }
  }, [])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    handleFiles(e.dataTransfer.files)
  }, [handleFiles])

  const handleDragOver = (e) => e.preventDefault()

  const handleBrowse = (e) => {
    handleFiles(e.target.files)
  }

  const handleAnalyze = async () => {
    if (!validPair) return

    setIsUploading(true)
    onAnalysisStart()

    try {
      const { dat_url, hea_url, base_name } = await uploadECGFiles(
        validPair.datFile,
        validPair.heaFile
      )

      const result = await analyzeECG({
        dat_url,
        hea_url,
        patient_note: patientNote || `Record: ${base_name}`,
      })

      onAnalysisComplete(result)
    } catch (err) {
      onError(err.message || 'Analysis failed. Please try again.')
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <section className="max-w-xl mx-auto mt-8">
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
          validPair
            ? 'border-green-400 bg-green-50/50'
            : validationError
              ? 'border-red-300 bg-red-50/50'
              : 'border-slate-300 bg-white hover:border-slate-400'
        }`}
      >
        {!draggedFiles ? (
          <>
            <p className="text-slate-600 text-lg">Drag .dat + .hea files here</p>
            <p className="text-slate-400 text-sm mt-1">or click to browse</p>
            <label className="inline-block mt-4 cursor-pointer">
              <span className="inline-block px-5 py-2 bg-slate-800 text-white rounded-lg text-sm hover:bg-slate-700 transition">
                Browse Files
              </span>
              <input
                type="file"
                accept=".dat,.hea"
                multiple
                onChange={handleBrowse}
                className="hidden"
              />
            </label>
          </>
        ) : validPair ? (
          <div className="space-y-2">
            <p className="text-green-700 font-medium text-lg">✓ Files validated</p>
            <p className="text-sm text-slate-600 font-mono">{validPair.datFile.name}</p>
            <p className="text-sm text-slate-600 font-mono">{validPair.heaFile.name}</p>
          </div>
        ) : (
          <p className="text-red-600 text-sm">{validationError}</p>
        )}
      </div>

      {validPair && (
        <div className="mt-4 space-y-3">
          <input
            type="text"
            placeholder="Patient ID / Note (optional)"
            value={patientNote}
            onChange={(e) => setPatientNote(e.target.value)}
            className="w-full px-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
          />
          <button
            onClick={handleAnalyze}
            disabled={isUploading}
            className={`w-full py-3 rounded-lg text-white font-medium text-base transition ${
              isUploading
                ? 'bg-slate-400 cursor-not-allowed'
                : 'bg-slate-800 hover:bg-slate-700'
            }`}
          >
            {isUploading ? 'Uploading & Analyzing...' : 'Analyze ECG'}
          </button>
        </div>
      )}
    </section>
  )
}
