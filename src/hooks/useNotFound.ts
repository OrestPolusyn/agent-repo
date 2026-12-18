import { useCallback, useState } from 'react'
import { hasNonLatinLetter, type NotFound } from '../search'

/**
 * Decides which "not found" message the search shows.
 * - Search text with non-Latin letters gives a 'non-latin' message. Paging hides it, as a new
 *   page load hides the API's "no match" message; new search text shows it again.
 * - Otherwise `noMatchText` (search text the API found nothing for) gives a 'no-match' message.
 */
export function useNotFound(searchText: string, noMatchText: string | null) {
  const [hidden, setHidden] = useState({ searchText, value: false })
  if (hidden.searchText !== searchText) setHidden({ searchText, value: false })
  const nonLatinHidden = hidden.searchText === searchText && hidden.value

  const hideNonLatin = useCallback(() => setHidden({ searchText, value: true }), [searchText])

  let notFound: NotFound | null = null
  if (hasNonLatinLetter(searchText) && !nonLatinHidden) notFound = { searchText, reason: 'non-latin' }
  else if (noMatchText !== null) notFound = { searchText: noMatchText, reason: 'no-match' }

  return { notFound, hideNonLatin }
}
