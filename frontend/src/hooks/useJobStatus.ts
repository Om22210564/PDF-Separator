import { useState, useEffect, useRef } from 'react'
import { getJobStatus, JobStatusResponse } from '../api/client'

const POLL_INTERVAL_MS = 2000

export function useJobStatus(jobId: string | null): JobStatusResponse | null {
  const [status, setStatus] = useState<JobStatusResponse | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!jobId) {
      setStatus(null)
      return
    }

    const poll = async () => {
      try {
        const data = await getJobStatus(jobId)
        setStatus(data)
        // Stop polling once the job reaches a terminal state
        if (data.status === 'done' || data.status === 'error') {
          if (intervalRef.current) clearInterval(intervalRef.current)
        }
      } catch {
        // Swallow transient network errors and keep polling
      }
    }

    poll() // Immediate first fetch — no delay
    intervalRef.current = setInterval(poll, POLL_INTERVAL_MS)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [jobId])

  return status
}
