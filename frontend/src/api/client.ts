const BASE_URL = '/api'

export interface UploadResponse {
  job_id: string
  filename: string
}

export interface JobStatusResponse {
  job_id: string
  status: 'pending' | 'processing' | 'done' | 'error'
  filename?: string
  total_pages?: number
  color_pages?: number[]
  bw_pages?: number[]
  has_color_pdf?: boolean
  has_bw_pdf?: boolean
  progress?: number
  error?: string
}

export async function uploadPDF(
  file: File,
  onProgress: (pct: number) => void
): Promise<UploadResponse> {
  return new Promise((resolve, reject) => {
    const formData = new FormData()
    formData.append('file', file)

    const xhr = new XMLHttpRequest()

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) {
        onProgress(Math.round((e.loaded / e.total) * 100))
      }
    })

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(JSON.parse(xhr.responseText) as UploadResponse)
      } else {
        try {
          const err = JSON.parse(xhr.responseText)
          reject(new Error(err.detail ?? 'Upload failed'))
        } catch {
          reject(new Error('Upload failed'))
        }
      }
    })

    xhr.addEventListener('error', () => reject(new Error('Network error during upload')))
    xhr.addEventListener('abort', () => reject(new Error('Upload cancelled')))

    xhr.open('POST', `${BASE_URL}/upload`)
    xhr.send(formData)
  })
}

export async function getJobStatus(jobId: string): Promise<JobStatusResponse> {
  const res = await fetch(`${BASE_URL}/status/${jobId}`)
  if (!res.ok) throw new Error('Failed to fetch job status')
  return res.json() as Promise<JobStatusResponse>
}

export function getDownloadURL(jobId: string, type: 'color' | 'bw'): string {
  return `${BASE_URL}/download/${jobId}/${type}`
}
