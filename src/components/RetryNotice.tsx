import { useEffect, useState } from 'react'
import type { RetryWait } from '../api/retryGate'

interface RetryNoticeProps {
  wait: RetryWait
}

/** Counts down to the next retry. Render it with key={wait.retryAt} so each new pause restarts it. */
export function RetryNotice({ wait }: RetryNoticeProps) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(timer)
  }, [])

  const seconds = Math.ceil((wait.retryAt - now) / 1000)
  if (seconds <= 0) return null

  return (
    <p className="progress__retry" role="status">
      The API is limiting requests. Retrying in {seconds} s (attempt {wait.attempt} of {wait.maxAttempts}).
    </p>
  )
}
