import { useEffect, useId, useRef } from 'react'
import { isTooShortToSearch, MIN_SEARCH_LENGTH, type NotFound } from '../search'

interface SearchBoxProps {
  value: string
  onChange: (value: string) => void
  disabled: boolean
  /** Set when the last search text gave no result, with the reason. */
  notFound: NotFound | null
}

export function SearchBox({ value, onChange, disabled, notFound }: SearchBoxProps) {
  const inputId = useId()
  const messageId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  // Disabling the field takes focus away from it; give focus back if the user was in the field.
  const restoreFocusRef = useRef(false)

  useEffect(() => {
    if (disabled || !restoreFocusRef.current) return
    restoreFocusRef.current = false
    // The user moved to another element while the field was disabled: leave the focus there.
    const active = document.activeElement
    if (active && active !== document.body && active !== inputRef.current) return
    inputRef.current?.focus()
  }, [disabled])

  let message: string | null = null
  if (isTooShortToSearch(value)) {
    message = `Enter at least ${MIN_SEARCH_LENGTH} characters to search`
  } else if (notFound) {
    message = `No characters found for “${notFound.searchText}”.`
    if (notFound.reason === 'non-latin') message += ' Use Latin letters.'
  }

  return (
    <div className="search">
      <label className="search__label" htmlFor={inputId}>
        Search by name
      </label>
      <input
        ref={inputRef}
        id={inputId}
        className="search__input"
        type="search"
        placeholder="e.g. Rick"
        autoComplete="off"
        value={value}
        disabled={disabled}
        aria-describedby={messageId}
        onChange={(event) => onChange(event.target.value)}
        onFocus={() => {
          restoreFocusRef.current = true
        }}
        onBlur={(event) => {
          if (!event.currentTarget.disabled) restoreFocusRef.current = false
        }}
      />
      <p id={messageId} className="search__message" role="status">
        {message}
      </p>
    </div>
  )
}
