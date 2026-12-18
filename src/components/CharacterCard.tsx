import { formatEpisode } from '../api/rickAndMorty'
import type { CharacterCardData } from '../hooks/useCharacterPage'
import { CharacterImage } from './CharacterImage'

interface CharacterCardProps {
  character: CharacterCardData
  onOpen: (character: CharacterCardData) => void
}

export function CharacterCard({ character, onOpen }: CharacterCardProps) {
  const { name, firstEpisode } = character

  return (
    <article className="card">
      <CharacterImage character={character} />
      <div className="card__body">
        <h2 className="card__name">
          {/* The button's click area covers the whole card (see .card__open::after). */}
          <button
            type="button"
            className="card__open"
            aria-haspopup="dialog"
            onClick={(event) => {
              // The second click of a double-click that closed the dialog can land on a card.
              if (event.detail <= 1) onOpen(character)
            }}
          >
            {name}
          </button>
        </h2>
        <p className="card__episode">
          <span className="card__episode-label">First seen in</span>
          <span className="card__episode-value">
            {firstEpisode ? formatEpisode(firstEpisode) : 'Unknown episode'}
          </span>
        </p>
      </div>
    </article>
  )
}
