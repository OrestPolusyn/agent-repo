/** Pause before each retry. The API's rate limit (HTTP 429) usually lifts within minutes. */
export const RETRY_DELAYS_MS = [2000, 4000, 8000] as const

export interface RetryWait {
  /** Which retry this is, starting at 1. */
  attempt: number
  maxAttempts: number
  /** Time (ms since epoch) when requests start again. */
  retryAt: number
}

export type AttemptResult<T> = { ok: true; value: T } | { ok: false }

export interface RetryGate {
  signal: AbortSignal
  /** Runs `attempt` again after a pause while it reports a retryable failure, up to RETRY_DELAYS_MS.length retries. */
  run<T>(attempt: () => Promise<AttemptResult<T>>): Promise<AttemptResult<T>>
}

export class ApiUnavailableError extends Error {
  constructor() {
    super('The Rick and Morty API is limiting requests or cannot be reached. Wait a minute and try again.')
    this.name = 'ApiUnavailableError'
  }
}

export function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve()
      return
    }
    const onAbort = () => {
      clearTimeout(timer)
      resolve()
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    signal.addEventListener('abort', onAbort, { once: true })
  })
}

/**
 * Creates one gate for all requests of a page load. When any request fails, every request
 * waits for the same pause, so the app does not keep hitting a rate-limited API.
 */
export function createRetryGate(signal: AbortSignal, onWait?: (wait: RetryWait) => void): RetryGate {
  let pausedUntil = 0

  async function run<T>(attempt: () => Promise<AttemptResult<T>>): Promise<AttemptResult<T>> {
    for (let failures = 0; ; failures += 1) {
      // Another request can extend the pause during the sleep, so check it again after each sleep.
      while (!signal.aborted && pausedUntil > Date.now()) await sleep(pausedUntil - Date.now(), signal)
      if (signal.aborted) return { ok: false }

      const result = await attempt()
      if (result.ok || signal.aborted || failures >= RETRY_DELAYS_MS.length) return result

      pausedUntil = Math.max(pausedUntil, Date.now() + RETRY_DELAYS_MS[failures])
      onWait?.({ attempt: failures + 1, maxAttempts: RETRY_DELAYS_MS.length, retryAt: pausedUntil })
    }
  }

  return { signal, run }
}
