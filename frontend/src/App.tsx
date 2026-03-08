import { useState } from 'react'
import { UploadResponse } from './api/client'
import UploadZone from './components/UploadZone'
import ProcessingState from './components/ProcessingState'
import ResultState from './components/ResultState'
import { useJobStatus } from './hooks/useJobStatus'

export default function App() {
  const [jobId, setJobId] = useState<string | null>(null)
  const jobStatus = useJobStatus(jobId)

  const handleUploaded = (response: UploadResponse) => {
    setJobId(response.job_id)
  }

  const handleReset = () => {
    setJobId(null)
  }

  // No job yet — show upload screen
  if (!jobId) {
    return <UploadZone onUploaded={handleUploaded} />
  }

  // Job finished successfully
  if (jobStatus?.status === 'done') {
    return <ResultState status={jobStatus} onReset={handleReset} />
  }

  // Job failed
  if (jobStatus?.status === 'error') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-2xl p-8 border border-red-100 shadow-sm text-center">
          <div className="w-14 h-14 bg-red-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg className="w-7 h-7 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Processing Failed</h2>
          <p className="text-gray-500 text-sm mb-6">
            {jobStatus.error ?? 'An unexpected error occurred.'}
          </p>
          <button
            onClick={handleReset}
            className="px-6 py-2.5 bg-gray-900 text-white rounded-xl font-medium text-sm hover:bg-gray-800 transition-colors"
          >
            Try again
          </button>
        </div>
      </div>
    )
  }

  // Pending or processing — show progress
  return (
    <ProcessingState
      status={jobStatus ?? { job_id: jobId, status: 'pending', progress: 0 }}
    />
  )
}
