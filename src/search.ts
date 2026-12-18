/** Search starts only when the trimmed text has at least this many characters. */
export const MIN_SEARCH_LENGTH = 3

/** Returns the trimmed text when it is long enough to search, otherwise ''. */
export function toSearchText(text: string): string {
  const trimmed = text.trim()
  return trimmed.length >= MIN_SEARCH_LENGTH ? trimmed : ''
}

/** True when the trimmed text has 1 to MIN_SEARCH_LENGTH - 1 characters. */
export function isTooShortToSearch(text: string): boolean {
  const length = text.trim().length
  return length > 0 && length < MIN_SEARCH_LENGTH
}

/**
 * A letter that is not Latin script, except "µ" (micro sign, Common script).
 * All character names in the API use Latin letters, so text with such a letter
 * (for example Cyrillic) cannot match and is not sent to the API.
 */
const NON_LATIN_LETTER = /(?!\p{Script=Latin}|µ)\p{L}/u

export function hasNonLatinLetter(text: string): boolean {
  return NON_LATIN_LETTER.test(text)
}

/** Why the page shows no new result for a search text. */
export interface NotFound {
  searchText: string
  /** 'no-match': the API found nothing. 'non-latin': the text has non-Latin letters and was not searched. */
  reason: 'no-match' | 'non-latin'
}
