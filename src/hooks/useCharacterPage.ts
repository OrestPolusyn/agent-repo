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
  image: string
  imageLoaded: boolean
  firstEpisode: Episode | null
}

interface LoadState {
  /** Identifies the request (page + retry attempt) this state belongs to. */
  key: string
  status: LoadStatus
  doneSteps: number
  /** 0 until the character list arrives; then 2 (two JSON requests) + one step per image. */
  totalSteps: number
  characters: CharacterCardData[]
  error: string | null
  /** Set when a request failed and all requests wait before the next try. */
  retryWait: RetryWait | null
}

function emptyState(key: string): LoadState {
  return { key, status: 'loading', doneSteps: 0, totalSteps: 0, characters: [], error: null, retryWait: null }
}

/** How long the bar stays at 100% before the cards replace it, so the user can see it complete. */
const COMPLETE_HOLD_MS = 300

export function toPercent(doneSteps: number, totalSteps: number): number {
  if (totalSteps <= 0) return 0
  return Math.min(100, Math.round((doneSteps / totalSteps) * 100))
}

export function useCharacterPage(page: number) {
  const [attempt, setAttempt] = useState(0)
  const [info, setInfo] = useState<PageInfo | null>(null)
  const key = `${page}:${attempt}`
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
        const data = await fetchCharacterPage(page, gate)
        if (signal.aborted) return
        setInfo(data.info)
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

        update({
          status: 'success',
          doneSteps: totalSteps,
          characters: data.results.map((character, index) => {
            const episodeId = firstEpisodeIds[index]
            return {
              id: character.id,
              name: character.name,
              image: character.image,
              imageLoaded: imagesLoaded[index],
              firstEpisode: episodeId === null ? null : (episodesById.get(episodeId) ?? null),
            }
          }),
        })
      } catch (error) {
        if (signal.aborted) return
        update({ status: 'error', error: error instanceof Error ? error.message : String(error) })
      }
    }

    void load()
    return () => controller.abort()
  }, [page, key])

  const retry = useCallback(() => setAttempt((value) => value + 1), [])

  const current = state.key === key ? state : emptyState(key)
  return {
    status: current.status,
    progress: toPercent(current.doneSteps, current.totalSteps),
    doneSteps: current.doneSteps,
    totalSteps: current.totalSteps,
    characters: current.characters,
    error: current.error,
    retryWait: current.retryWait,
    info,
    retry,
  }
}
