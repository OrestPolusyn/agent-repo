import { useState } from 'react'
import type { CharacterCardData } from '../hooks/useCharacterPage'

interface CharacterImageProps {
  character: CharacterCardData
}

/** The character's picture, or a "No image" block when it could not be loaded. */
export function CharacterImage({ character }: CharacterImageProps) {
  const { name, image, imageLoaded } = character
  // The <img> can still fail if the browser requests the image again and the API is rate-limited.
  const [imageFailed, setImageFailed] = useState(false)

  if (!imageLoaded || imageFailed) {
    return (
      <div className="card__image card__image--placeholder" role="img" aria-label={`No image for ${name}`}>
        No image
      </div>
    )
  }

  return (
    <img
      className="card__image"
      src={image}
      alt={name}
      width={300}
      height={300}
      onError={() => setImageFailed(true)}
    />
  )
}
