/** Search starts only when the trimmed text has at least this many characters. */
export const MIN_SEARCH_LENGTH = 3

/**
 * A letter that is neither Latin nor Common script (Common covers letters such as "µ").
 * All character names in the API use Latin letters, so text with such a letter
 * (for example Cyrillic) cannot match and is not sent to the API.
 */
const NON_LATIN_LETTER = /(?!\p{Script=Latin}|\p{Script=Common})\p{L}/u

export function hasNonLatinLetter(text: string): boolean {
  return NON_LATIN_LETTER.test(text)
}

/** Why the page shows no new result for a search text. */
export interface NotFound {
  /** The search text. */
  name: string
  /** 'no-match': the API found nothing. 'non-latin': the text has non-Latin letters and was not searched. */
  reason: 'no-match' | 'non-latin'
}
