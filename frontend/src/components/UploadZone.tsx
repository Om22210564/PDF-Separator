import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { uploadPDF, UploadResponse } from '../api/client'

interface Props {
  onUploaded: (response: UploadResponse) => void
}

export default function UploadZone({ onUploaded }: Props) {
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const file = acceptedFiles[0]
      if (!file) return

      setError(null)
      setUploading(true)
      setUploadProgress(0)

      try {
        const response = await uploadPDF(file, setUploadProgress)
        onUploaded(response)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Upload failed')
        setUploading(false)
      }
    },
    [onUploaded]
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    disabled: uploading,
  })

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-100 rounded-2xl mb-4">
            <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">PDF Page Separator</h1>
          <p className="mt-2 text-gray-500">Automatically split color and black &amp; white pages</p>
        </div>

        {/* Drop zone or upload progress */}
        {!uploading ? (
          <div
            {...getRootProps()}
            className={`
              border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer
              transition-all duration-200
              ${isDragActive
                ? 'border-indigo-500 bg-indigo-50'
                : 'border-gray-300 bg-white hover:border-indigo-400 hover:bg-gray-50'
              }
            `}
          >
            <input {...getInputProps()} />
            <svg className="mx-auto w-12 h-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            {isDragActive ? (
              <p className="text-indigo-600 font-medium text-lg">Drop it here!</p>
            ) : (
              <>
                <p className="text-gray-700 font-medium text-lg">Drop your PDF here</p>
                <p className="text-gray-400 mt-1">or click to browse</p>
                <p className="text-gray-400 text-sm mt-4">Maximum file size: 50 MB</p>
              </>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
            <p className="text-gray-700 font-medium mb-3">Uploading...</p>
            <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
              <div
                className="h-2.5 rounded-full bg-indigo-500 transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
            <p className="text-gray-400 text-sm mt-2">{uploadProgress}%</p>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl">
            <p className="text-red-600 text-sm">{error}</p>
            <button
              onClick={() => setError(null)}
              className="text-red-500 text-sm mt-1 underline hover:no-underline"
            >
              Try again
            </button>
          </div>
        )}

        <p className="text-center text-gray-400 text-xs mt-6">
          Files are processed securely and deleted after 1 hour
        </p>
      </div>
    </div>
  )
}
