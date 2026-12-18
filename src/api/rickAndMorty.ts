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
  status: string
  species: string
  /** Subspecies or a short note; '' when the character has none. */
  type: string
  gender: string
  origin: { name: string }
  /** Last known location. */
  location: { name: string }
  image: string
  episode: string[]
}

export interface Episode {
  id: number
  name: string
  /** Episode code, for example "S01E01". */
  episode: string
}

/** Episode code and name as the page shows them, for example "S01E01 · Pilot". */
export function formatEpisode({ episode, name }: Episode): string {
  return `${episode} · ${name}`
}

interface CharacterPageResponse {
  info: PageInfo
  results: Character[]
}

interface GetJsonOptions {
  /** Resolve null on HTTP 404 instead of throwing. The API answers 404 when a filter matches nothing. */
  notFoundAsNull?: boolean
}

/**
 * A rate-limited response (HTTP 429) has no CORS header, so the browser reports it only as a
 * network error ("Failed to fetch"). Network errors, 429 and 5xx are therefore retried.
 */
async function getJson<T>(url: string, gate: RetryGate): Promise<T>
async function getJson<T>(url: string, gate: RetryGate, options: GetJsonOptions): Promise<T | null>
async function getJson<T>(url: string, gate: RetryGate, options: GetJsonOptions = {}): Promise<T | null> {
  const { signal } = gate
  const result = await gate.run(async (): Promise<AttemptResult<T | null>> => {
    let response: Response
    try {
      response = await fetch(url, { signal })
    } catch (error) {
      if (signal.aborted) throw error
      return { ok: false }
    }
    if (response.status === 429 || response.status >= 500) return { ok: false }
    if (response.status === 404 && options.notFoundAsNull) return { ok: true, value: null }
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

const EMPTY_PAGE: CharacterPageResponse = {
  info: { count: 0, pages: 0, next: null, prev: null },
  results: [],
}

/**
 * Gets one page of characters. With `name`, only characters whose name contains it
 * (case-insensitive); a name that matches nothing gives an empty page instead of an error.
 */
export async function fetchCharacterPage(
  page: number,
  gate: RetryGate,
  name = '',
): Promise<CharacterPageResponse> {
  const params = new URLSearchParams({ page: String(page) })
  const url = `${API_BASE}/character?`
  if (!name) return getJson<CharacterPageResponse>(url + params.toString(), gate)

  params.set('name', name)
  const data = await getJson<CharacterPageResponse>(url + params.toString(), gate, { notFoundAsNull: true })
  return data ?? EMPTY_PAGE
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
 * (images come from the same rate-limited host). Resolves false if the image does not exist, if
 * every attempt fails or on abort.
 */
export async function preloadImage(src: string, gate: RetryGate): Promise<boolean> {
  const result = await gate.run(async (): Promise<AttemptResult<boolean>> => {
    if (await loadImageOnce(src, gate.signal)) return { ok: true, value: true }
    // A missing image stays missing: finish now, because the page waits for every image.
    if (await isImageMissing(src, gate.signal)) return { ok: true, value: false }
    return { ok: false }
  })
  return result.ok && result.value
}

/** An image error does not say why the image failed, so this asks the API for the HTTP status. */
async function isImageMissing(src: string, signal: AbortSignal): Promise<boolean> {
  try {
    const response = await fetch(src, { method: 'HEAD', signal })
    return response.status === 404
  } catch {
    // Rate limit (no CORS header), network error or abort: the image may exist.
    return false
  }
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
