import { JobStatusResponse, getDownloadURL } from '../api/client'

interface Props {
  status: JobStatusResponse
  onReset: () => void
}

function PageBadges({ pages }: { pages: number[] }) {
  const MAX_DISPLAY = 20
  const display = pages.slice(0, MAX_DISPLAY)
  const remaining = pages.length - display.length

  return (
    <div className="flex flex-wrap gap-1 mt-3">
      {display.map((p) => (
        <span
          key={p}
          className="inline-block px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs font-mono"
        >
          {p}
        </span>
      ))}
      {remaining > 0 && (
        <span className="inline-block px-2 py-0.5 bg-gray-100 text-gray-400 rounded text-xs">
          +{remaining} more
        </span>
      )}
    </div>
  )
}

export default function ResultState({ status, onReset }: Props) {
  const jobId = status.job_id
  const colorPages = status.color_pages ?? []
  const bwPages = status.bw_pages ?? []

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="w-full max-w-2xl">
        {/* Success header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-green-100 rounded-2xl mb-4">
            <svg className="w-7 h-7 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Done!</h2>
          <p className="text-gray-500 mt-1">
            {status.total_pages} pages processed from{' '}
            <span className="font-medium text-gray-700">{status.filename}</span>
          </p>
        </div>

        {/* Result cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Color card */}
          <div className="bg-white rounded-2xl p-6 border border-purple-100 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center text-xl">
                🎨
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Color Pages</h3>
                <p className="text-purple-600 text-sm font-medium">{colorPages.length} pages</p>
              </div>
            </div>

            {colorPages.length > 0 ? (
              <>
                <PageBadges pages={colorPages} />
                <a
                  href={getDownloadURL(jobId, 'color')}
                  download
                  className="mt-4 flex items-center justify-center gap-2 w-full py-2.5
                             bg-purple-600 hover:bg-purple-700 text-white rounded-xl
                             font-medium text-sm transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Download Color PDF
                </a>
              </>
            ) : (
              <p className="text-gray-400 text-sm mt-3">No color pages found</p>
            )}
          </div>

          {/* B&W card */}
          <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center text-xl">
                ◻
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Black &amp; White Pages</h3>
                <p className="text-gray-600 text-sm font-medium">{bwPages.length} pages</p>
              </div>
            </div>

            {bwPages.length > 0 ? (
              <>
                <PageBadges pages={bwPages} />
                <a
                  href={getDownloadURL(jobId, 'bw')}
                  download
                  className="mt-4 flex items-center justify-center gap-2 w-full py-2.5
                             bg-gray-800 hover:bg-gray-900 text-white rounded-xl
                             font-medium text-sm transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Download B&amp;W PDF
                </a>
              </>
            ) : (
              <p className="text-gray-400 text-sm mt-3">No B&amp;W pages found</p>
            )}
          </div>
        </div>

        <div className="text-center mt-6">
          <button
            onClick={onReset}
            className="text-indigo-600 hover:text-indigo-700 font-medium text-sm"
          >
            Process another file
          </button>
        </div>
      </div>
    </div>
  )
}
