import { useCallback, useEffect, useState } from 'react'
import {
  episodeIdFromUrl,
  fetchCharacterPage,
  fetchEpisodes,
  preloadImage,
  type Episode,
  type PageInfo,
} from '../api/rickAndMorty'
import { createRetryGate, sleep, type RetryWait } from '../api/retryGate'

export type LoadStatus = 'loading' | 'success' | 'error'

export interface CharacterCardData {
  id: number
  name: string
  status: string
  species: string
  type: string
  gender: string
  origin: string
  location: string
  image: string
  imageLoaded: boolean
  firstEpisode: Episode | null
  episodeCount: number
}

/** The result the page shows: the last load that found characters. */
export interface DisplayedResult {
  /** Search text of this result; '' for the full catalog. */
  name: string
  page: number
  info: PageInfo
  characters: CharacterCardData[]
}

interface LoadState {
  /** Identifies the request (search name + page + retry attempt) this state belongs to. */
  key: string
  status: LoadStatus
  doneSteps: number
  /** 0 until the character list arrives; then 2 (two JSON requests) + one step per image. */
  totalSteps: number
  /** True when the search finished and matched no characters. */
  notFound: boolean
  error: string | null
  /** Set when a request failed and all requests wait before the next try. */
  retryWait: RetryWait | null
}

function emptyState(key: string): LoadState {
  return { key, status: 'loading', doneSteps: 0, totalSteps: 0, notFound: false, error: null, retryWait: null }
}

/** How long the bar stays at 100% before the cards replace it, so the user can see it complete. */
const COMPLETE_HOLD_MS = 300

export function toPercent(doneSteps: number, totalSteps: number): number {
  if (totalSteps <= 0) return 0
  return Math.min(100, Math.round((doneSteps / totalSteps) * 100))
}

/**
 * Loads one page of characters, filtered by `name` when it is not empty.
 * A search that matches nothing keeps the previous result in `displayed` and sets `notFoundName`.
 */
export function useCharacterPage(page: number, name: string) {
  const [attempt, setAttempt] = useState(0)
  const [displayed, setDisplayed] = useState<DisplayedResult | null>(null)
  const key = `${name}:${page}:${attempt}`
  const [state, setState] = useState<LoadState>(() => emptyState(key))

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    const update = (patch: Partial<LoadState>) => {
      if (signal.aborted) return
      setState((prev) => ({ ...(prev.key === key ? prev : emptyState(key)), ...patch, key }))
    }
    const gate = createRetryGate(signal, (retryWait) => update({ retryWait }))

    async function load() {
      try {
        const data = await fetchCharacterPage(page, gate, name)
        if (signal.aborted) return
        const totalSteps = 2 + data.results.length
        update({ doneSteps: 1, totalSteps })

        const firstEpisodeIds = data.results.map((character) => episodeIdFromUrl(character.episode[0]))
        const uniqueIds = [...new Set(firstEpisodeIds.filter((id): id is number => id !== null))]
        const episodes = await fetchEpisodes(uniqueIds, gate)
        const episodesById = new Map(episodes.map((episode) => [episode.id, episode]))
        let doneSteps = 2
        update({ doneSteps })

        const imagesLoaded = await Promise.all(
          data.results.map(async (character) => {
            const loaded = await preloadImage(character.image, gate)
            doneSteps += 1
            update({ doneSteps })
            return loaded
          }),
        )
        if (signal.aborted) return

        update({ doneSteps: totalSteps })
        await sleep(COMPLETE_HOLD_MS, signal)
        if (signal.aborted) return

        if (name && data.results.length === 0) {
          update({ status: 'success', doneSteps: totalSteps, notFound: true })
          return
        }

        setDisplayed({
          name,
          page,
          info: data.info,
          characters: data.results.map((character, index) => {
            const episodeId = firstEpisodeIds[index]
            return {
              id: character.id,
              name: character.name,
              status: character.status,
              species: character.species,
              type: character.type,
              gender: character.gender,
              origin: character.origin.name,
              location: character.location.name,
              image: character.image,
              imageLoaded: imagesLoaded[index],
              firstEpisode: episodeId === null ? null : (episodesById.get(episodeId) ?? null),
              episodeCount: character.episode.length,
            }
          }),
        })
        update({ status: 'success', doneSteps: totalSteps })
      } catch (error) {
        if (signal.aborted) return
        update({ status: 'error', error: error instanceof Error ? error.message : String(error) })
      }
    }

    void load()
    return () => controller.abort()
  }, [page, name, key])

  const retry = useCallback(() => setAttempt((value) => value + 1), [])

  const current = state.key === key ? state : emptyState(key)
  return {
    status: current.status,
    progress: toPercent(current.doneSteps, current.totalSteps),
    doneSteps: current.doneSteps,
    totalSteps: current.totalSteps,
    displayed,
    notFoundName: current.notFound ? name : null,
    error: current.error,
    retryWait: current.retryWait,
    retry,
  }
}
