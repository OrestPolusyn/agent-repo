import { useState } from 'react'
import { CharacterCard } from './components/CharacterCard'
import { Pagination } from './components/Pagination'
import { ProgressBar } from './components/ProgressBar'
import { RetryNotice } from './components/RetryNotice'
import { SearchBox } from './components/SearchBox'
import { useCharacterPage } from './hooks/useCharacterPage'
import { useDebouncedValue } from './hooks/useDebouncedValue'
import { hasNonLatinLetter, MIN_SEARCH_LENGTH, type NotFound } from './search'
import './App.css'

/** Pause after the last key press before the search starts. */
const SEARCH_DELAY_MS = 400

function App() {
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebouncedValue(query.trim(), SEARCH_DELAY_MS)
  const searchName = debouncedQuery.length >= MIN_SEARCH_LENGTH ? debouncedQuery : ''
  // Text with non-Latin letters cannot match any name: no request, the last result stays.
  const isNonLatin = hasNonLatinLetter(searchName)

  const [request, setRequest] = useState({ name: '', page: 1 })
  // Paging hides the non-Latin message, as a new page load hides the API's "no match" message.
  const [nonLatinHidden, setNonLatinHidden] = useState(false)
  // A new search text starts again from page 1.
  const [lastSearchName, setLastSearchName] = useState(searchName)
  if (searchName !== lastSearchName) {
    setLastSearchName(searchName)
    setNonLatinHidden(false)
    if (!isNonLatin) setRequest({ name: searchName, page: 1 })
  }

  const { status, progress, doneSteps, totalSteps, displayed, notFoundName, error, retryWait, retry } =
    useCharacterPage(request.page, request.name)

  let notFound: NotFound | null = null
  if (isNonLatin && !nonLatinHidden) notFound = { name: searchName, reason: 'non-latin' }
  else if (notFoundName !== null) notFound = { name: notFoundName, reason: 'no-match' }

  const goToPage = (page: number) => {
    if (!displayed) return
    setNonLatinHidden(true)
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
