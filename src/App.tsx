import { useState } from 'react'
import { CharacterCard } from './components/CharacterCard'
import { Pagination } from './components/Pagination'
import { ProgressBar } from './components/ProgressBar'
import { RetryNotice } from './components/RetryNotice'
import { useCharacterPage } from './hooks/useCharacterPage'
import './App.css'

function App() {
  const [page, setPage] = useState(1)
  const { status, progress, doneSteps, totalSteps, characters, error, retryWait, info, retry } =
    useCharacterPage(page)

  const goToPage = (nextPage: number) => {
    setPage(nextPage)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="app">
      <header className="app__header">
        <h1 className="app__title">Rick and Morty Characters</h1>
        {info && <p className="app__count">{info.count} characters</p>}
      </header>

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

        {status === 'success' && (
          <ul className="grid">
            {characters.map((character) => (
              <li key={character.id}>
                <CharacterCard character={character} />
              </li>
            ))}
          </ul>
        )}
      </main>

      {info && (
        <Pagination page={page} totalPages={info.pages} disabled={status === 'loading'} onChange={goToPage} />
      )}
    </div>
  )
}

export default App
