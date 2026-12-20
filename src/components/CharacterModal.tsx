import { useEffect, useId, useRef, type MouseEvent } from 'react'
import { formatEpisode } from '../api/rickAndMorty'
import type { CharacterCardData } from '../hooks/useCharacterPage'
import { CharacterImage } from './CharacterImage'

interface CharacterModalProps {
  character: CharacterCardData
  /** Called after the dialog has closed, whatever closed it. */
  onClose: () => void
}

/** False for a missing or empty value and for the API's "unknown": such a row is not shown. */
function hasValue(value: string | null | undefined): value is string {
  const text = value?.trim().toLowerCase()
  return Boolean(text) && text !== 'unknown'
}

function detailRows(character: CharacterCardData) {
  const { firstEpisode } = character
  const rows = [
    { label: 'Status', value: character.status },
    { label: 'Species', value: character.species },
    { label: 'Type', value: character.type },
    { label: 'Gender', value: character.gender },
    { label: 'Origin', value: character.origin },
    { label: 'Current location', value: character.location },
    { label: 'First seen in', value: firstEpisode && formatEpisode(firstEpisode) },
    { label: 'Episodes', value: String(character.episodeCount) },
  ]
  return rows.filter((row) => hasValue(row.value))
}

/**
 * True when the pointer is on the backdrop. The target alone is not enough: the dialog is also the
 * target on its own border, and it can be for a click pressed and released on different elements.
 */
function isOnBackdrop(event: MouseEvent<HTMLDialogElement>): boolean {
  if (event.target !== event.currentTarget) return false
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect()
  const { clientX, clientY } = event
  return clientX < left || clientX > right || clientY < top || clientY > bottom
}

/**
 * Stops the rest of a double-click whose first click closed the dialog. Without this, its second
 * click presses whatever was under the dialog, and its mousedown takes focus from the card.
 * The next press or click that is not part of the double-click works as usual and ends this.
 */
function ignoreRestOfDoubleClick() {
  const controller = new AbortController()
  const ignore = (event: globalThis.MouseEvent) => {
    if (event.detail <= 1) {
      controller.abort()
      return
    }
    event.preventDefault()
    event.stopPropagation()
  }
  const options = { capture: true, signal: controller.signal }
  document.addEventListener('mousedown', ignore, options)
  document.addEventListener('click', ignore, options)
}

/** Shows a character's details. The dialog is open for as long as this component is rendered. */
export function CharacterModal({ character, onClose }: CharacterModalProps) {
  const titleId = useId()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const pressedOutsideRef = useRef(false)
  // True until a new press on the dialog. Until then, a mouse event with detail > 1 belongs to
  // the double-click on a card whose first click opened the dialog.
  const isOpeningRef = useRef(true)

  // No close() in a cleanup: in development StrictMode runs the effect twice, and the "close"
  // event of such a cleanup would arrive after the second run and close the new dialog.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || dialog.open) return
    dialog.showModal()
    closeButtonRef.current?.focus()
  }, [])

  const closeOnClick = (event: MouseEvent) => {
    if (event.detail > 1 && isOpeningRef.current) return
    dialogRef.current?.close()
    ignoreRestOfDoubleClick()
  }

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-labelledby={titleId}
      onClose={onClose}
      // The rest of the double-click that opened the dialog must not select its text or take
      // focus from Close.
      onMouseDown={(event) => {
        if (event.detail <= 1) isOpeningRef.current = false
        else if (isOpeningRef.current) event.preventDefault()
      }}
      // Only a click that starts and ends on the backdrop closes the dialog, so selecting text
      // and releasing the pointer outside does not.
      onPointerDown={(event) => {
        pressedOutsideRef.current = isOnBackdrop(event)
      }}
      onClick={(event) => {
        if (pressedOutsideRef.current && isOnBackdrop(event)) closeOnClick(event)
      }}
    >
      <div className="modal__content">
        <div className="modal__scroll">
          <div className="modal__image">
            <CharacterImage character={character} />
          </div>
          <div className="modal__details">
            <h2 id={titleId} className="modal__name">
              {character.name}
            </h2>
            <dl className="modal__rows">
              {detailRows(character).map(({ label, value }) => (
                <div key={label}>
                  <dt className="modal__label">{label}</dt>
                  <dd className="modal__value">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        <div className="modal__footer">
          <button ref={closeButtonRef} type="button" onClick={closeOnClick}>
            Close
          </button>
        </div>
      </div>
    </dialog>
  )
}
