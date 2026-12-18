import { useState } from 'react'
import { CharacterCard } from './components/CharacterCard'
import { CharacterModal } from './components/CharacterModal'
import { Pagination } from './components/Pagination'
import { ProgressBar } from './components/ProgressBar'
import { RetryNotice } from './components/RetryNotice'
import { SearchBox } from './components/SearchBox'
import { ThemeToggle } from './components/ThemeToggle'
import { useCharacterPage, type CharacterCardData } from './hooks/useCharacterPage'
import { useDebouncedValue } from './hooks/useDebouncedValue'
import { useNotFound } from './hooks/useNotFound'
import { hasNonLatinLetter, toSearchText } from './search'
import './App.css'

/** Pause after the last key press before the search starts. */
const SEARCH_DELAY_MS = 400

function App() {
  const [query, setQuery] = useState('')
  const searchText = toSearchText(useDebouncedValue(query, SEARCH_DELAY_MS))

  const [request, setRequest] = useState({ name: '', page: 1 })
  // A new search text starts again from page 1. Text with non-Latin letters cannot match
  // any name: no request, the last result stays.
  const [lastSearchText, setLastSearchText] = useState(searchText)
  if (searchText !== lastSearchText) {
    setLastSearchText(searchText)
    if (!hasNonLatinLetter(searchText)) setRequest({ name: searchText, page: 1 })
  }

  const { status, progress, doneSteps, totalSteps, displayed, notFoundName, error, retryWait, retry } =
    useCharacterPage(request.page, request.name)
  const { notFound, hideNonLatin } = useNotFound(searchText, notFoundName)

  /** The character whose details are open. */
  const [selected, setSelected] = useState<CharacterCardData | null>(null)

  // After a failed search, `displayed` is the result of an older search and its cards are hidden.
  const failedNewSearch = status === 'error' && request.name !== displayed?.name

  const goToPage = (page: number) => {
    if (!displayed) return
    hideNonLatin()
    setRequest({ name: displayed.name, page })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="app">
      <header className="app__header">
        <h1 className="app__title">Rick and Morty Characters</h1>
        {displayed && (
          <p className="app__count">
            {displayed.name
              ? `${displayed.info.count} characters match “${displayed.name}”`
              : `${displayed.info.count} characters`}
          </p>
        )}
        <ThemeToggle />
      </header>

      <SearchBox
        value={query}
        onChange={setQuery}
        disabled={status === 'loading'}
        notFound={notFound}
      />

      <main className="app__main">
        {status === 'loading' && (
          <ProgressBar
            value={progress}
            label="Loading characters"
            detail={totalSteps > 0 ? `${doneSteps} of ${totalSteps} items loaded` : 'Requesting character list'}
          >
            {retryWait && <RetryNotice key={retryWait.retryAt} wait={retryWait} />}
          </ProgressBar>
        )}

        {status === 'error' && (
          <div className="error" role="alert">
            <p className="error__title">Could not load characters.</p>
            <p>{error}</p>
            <button type="button" onClick={retry}>
              Try again
            </button>
          </div>
        )}

        {status === 'success' && displayed && (
          <ul className="grid">
            {displayed.characters.map((character) => (
              <li key={character.id}>
                <CharacterCard character={character} onOpen={setSelected} />
              </li>
            ))}
          </ul>
        )}
      </main>

      {displayed && displayed.info.pages > 0 && !failedNewSearch && (
        <Pagination
          // While another page of the same result loads, show the page that was asked for.
          page={request.name === displayed.name ? request.page : displayed.page}
          totalPages={displayed.info.pages}
          disabled={status === 'loading'}
          onChange={goToPage}
        />
      )}

      {selected && <CharacterModal character={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}

export default App
