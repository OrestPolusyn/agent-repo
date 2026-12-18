import { useState } from 'react'
import type { CharacterCardData } from '../hooks/useCharacterPage'

interface CharacterCardProps {
  character: CharacterCardData
}

export function CharacterCard({ character }: CharacterCardProps) {
  const { name, image, imageLoaded, firstEpisode } = character
  // The <img> can still fail if the browser requests the image again and the API is rate-limited.
  const [imageFailed, setImageFailed] = useState(false)

  return (
    <article className="card">
      {imageLoaded && !imageFailed ? (
        <img
          className="card__image"
          src={image}
          alt={name}
          width={300}
          height={300}
          onError={() => setImageFailed(true)}
        />
      ) : (
        <div className="card__image card__image--placeholder" role="img" aria-label={`No image for ${name}`}>
          No image
        </div>
      )}
      <div className="card__body">
        <h2 className="card__name">{name}</h2>
        <p className="card__episode">
          <span className="card__episode-label">First seen in</span>
          <span className="card__episode-value">
            {firstEpisode ? `${firstEpisode.episode} · ${firstEpisode.name}` : 'Unknown episode'}
          </span>
        </p>
      </div>
    </article>
  )
}
