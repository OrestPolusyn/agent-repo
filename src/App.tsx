import { useState } from 'react'
import { CharacterCard } from './components/CharacterCard'
import { Pagination } from './components/Pagination'
import { ProgressBar } from './components/ProgressBar'
import { RetryNotice } from './components/RetryNotice'
import { MIN_SEARCH_LENGTH, NON_LATIN_LETTER, SearchBox } from './components/SearchBox'
import { useCharacterPage } from './hooks/useCharacterPage'
import { useDebouncedValue } from './hooks/useDebouncedValue'
import './App.css'

/** Pause after the last key press before the search starts. */
const SEARCH_DELAY_MS = 400

function App() {
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebouncedValue(query.trim(), SEARCH_DELAY_MS)
  const searchName = debouncedQuery.length >= MIN_SEARCH_LENGTH ? debouncedQuery : ''
  // Text with non-Latin letters cannot match any name: no request, the last result stays.
  const nonLatinName = NON_LATIN_LETTER.test(searchName) ? searchName : null

  const [request, setRequest] = useState({ name: '', page: 1 })
  // A new search text starts again from page 1.
  const [lastSearchName, setLastSearchName] = useState(searchName)
  if (searchName !== lastSearchName) {
    setLastSearchName(searchName)
    if (nonLatinName === null) setRequest({ name: searchName, page: 1 })
  }

  const { status, progress, doneSteps, totalSteps, displayed, notFoundName, error, retryWait, retry } =
    useCharacterPage(request.page, request.name)

  const goToPage = (page: number) => {
    if (!displayed) return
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
      </header>

      <SearchBox
        value={query}
        onChange={setQuery}
        disabled={status === 'loading'}
        notFoundName={nonLatinName ?? notFoundName}
        notFoundNonLatin={nonLatinName !== null}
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
                <CharacterCard character={character} />
              </li>
            ))}
          </ul>
        )}
      </main>

      {displayed && displayed.info.pages > 0 && (
        <Pagination
          // While another page of the same result loads, show the page that was asked for.
          page={request.name === displayed.name ? request.page : displayed.page}
          totalPages={displayed.info.pages}
          disabled={status === 'loading'}
          onChange={goToPage}
        />
      )}
    </div>
  )
}

export default App
