import { ApiUnavailableError, type AttemptResult, type RetryGate } from './retryGate'

const API_BASE = 'https://rickandmortyapi.com/api'

export interface PageInfo {
  count: number
  pages: number
  next: string | null
  prev: string | null
}

export interface Character {
  id: number
  name: string
  image: string
  episode: string[]
}

export interface Episode {
  id: number
  name: string
  /** Episode code, for example "S01E01". */
  episode: string
}

interface CharacterPageResponse {
  info: PageInfo
  results: Character[]
}

/**
 * A rate-limited response (HTTP 429) has no CORS header, so the browser reports it only as a
 * network error ("Failed to fetch"). Network errors, 429 and 5xx are therefore retried.
 */
async function getJson<T>(url: string, gate: RetryGate): Promise<T> {
  const { signal } = gate
  const result = await gate.run(async (): Promise<AttemptResult<T>> => {
    let response: Response
    try {
      response = await fetch(url, { signal })
    } catch (error) {
      if (signal.aborted) throw error
      return { ok: false }
    }
    if (response.status === 429 || response.status >= 500) return { ok: false }
    if (!response.ok) {
      throw new Error(`Request failed: ${response.status} ${response.statusText}`)
    }
    return { ok: true, value: (await response.json()) as T }
  })
  if (!result.ok) {
    signal.throwIfAborted()
    throw new ApiUnavailableError()
  }
  return result.value
}

export function fetchCharacterPage(page: number, gate: RetryGate): Promise<CharacterPageResponse> {
  return getJson<CharacterPageResponse>(`${API_BASE}/character?page=${page}`, gate)
}

/** Returns the numeric id at the end of an episode URL, or null if there is none. */
export function episodeIdFromUrl(url: string | undefined): number | null {
  if (!url) return null
  const id = Number(url.split('/').pop())
  return Number.isInteger(id) && id > 0 ? id : null
}

/**
 * Gets several episodes in one request.
 * The API returns an object (not an array) when only one id is requested.
 */
export async function fetchEpisodes(ids: number[], gate: RetryGate): Promise<Episode[]> {
  if (ids.length === 0) return []
  const data = await getJson<Episode | Episode[]>(`${API_BASE}/episode/${ids.join(',')}`, gate)
  return Array.isArray(data) ? data : [data]
}

/**
 * Loads an image into the browser cache, retrying after a pause when it fails
 * (images come from the same rate-limited host). Resolves false if every attempt fails or on abort.
 */
export async function preloadImage(src: string, gate: RetryGate): Promise<boolean> {
  const result = await gate.run(async (): Promise<AttemptResult<true>> =>
    (await loadImageOnce(src, gate.signal)) ? { ok: true, value: true } : { ok: false },
  )
  return result.ok
}

function loadImageOnce(src: string, signal: AbortSignal): Promise<boolean> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve(false)
      return
    }
    const image = new Image()
    const finish = (loaded: boolean) => {
      image.onload = null
      image.onerror = null
      signal.removeEventListener('abort', onAbort)
      resolve(loaded)
    }
    const onAbort = () => finish(false)
    image.onload = () => finish(true)
    image.onerror = () => finish(false)
    signal.addEventListener('abort', onAbort, { once: true })
    image.src = src
  })
}
