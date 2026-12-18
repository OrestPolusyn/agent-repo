import { useEffect, useId, useRef } from 'react'

export const MIN_SEARCH_LENGTH = 3

/**
 * Matches a letter of any script except Latin. All character names in the API use Latin letters,
 * so text with such a letter (for example Cyrillic) cannot match and is not sent to the API.
 */
export const NON_LATIN_LETTER = /(?!\p{Script=Latin})\p{L}/u

interface SearchBoxProps {
  value: string
  onChange: (value: string) => void
  disabled: boolean
  /** Search text that matched no characters, or null. */
  notFoundName: string | null
  /** True when `notFoundName` was not searched because it has non-Latin letters. */
  notFoundNonLatin: boolean
}

export function SearchBox({ value, onChange, disabled, notFoundName, notFoundNonLatin }: SearchBoxProps) {
  const inputId = useId()
  const messageId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  // Disabling the field takes focus away from it; give focus back if the user was in the field.
  const restoreFocusRef = useRef(false)

  useEffect(() => {
    if (disabled || !restoreFocusRef.current) return
    restoreFocusRef.current = false
    inputRef.current?.focus()
  }, [disabled])

  const length = value.trim().length
  let message: string | null = null
  if (length > 0 && length < MIN_SEARCH_LENGTH) {
    message = `Enter at least ${MIN_SEARCH_LENGTH} characters to search`
  } else if (notFoundName) {
    message = `No characters found for “${notFoundName}”.${notFoundNonLatin ? ' Use Latin letters.' : ''}`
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
