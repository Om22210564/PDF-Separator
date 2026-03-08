import { JobStatusResponse } from '../api/client'

interface Props {
  status: JobStatusResponse
}

function getStatusLabel(progress: number): string {
  if (progress < 80) return 'Detecting color pages...'
  if (progress < 100) return 'Splitting PDF...'
  return 'Finalizing...'
}

export default function ProcessingState({ status }: Props) {
  const progress = status.progress ?? 0

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="w-full max-w-lg bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-indigo-100 rounded-2xl mb-4">
            <svg
              className="w-7 h-7 text-indigo-600 animate-spin"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-gray-900">Analyzing your PDF</h2>
          <p className="text-gray-500 text-sm mt-1 truncate max-w-xs mx-auto">
            {status.filename}
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">{getStatusLabel(progress)}</span>
            <span className="text-indigo-600 font-medium">{progress}%</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
            <div
              className="h-3 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="mt-6 flex items-center gap-2 text-gray-400 text-xs justify-center">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Using pixel-level color analysis for accuracy
        </div>
      </div>
    </div>
  )
}
