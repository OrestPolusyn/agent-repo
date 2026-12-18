import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

export type Theme = 'light' | 'dark'

/**
 * The inline script in index.html sets the first theme before the page is painted. Keep these the
 * same in both files: this key, the valid values and the fallback to the system theme.
 */
const STORAGE_KEY = 'theme'

/** True when the user has chosen a theme. localStorage can throw when the browser blocks it. */
function hasStoredTheme(): boolean {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored === 'light' || stored === 'dark'
  } catch {
    return false
  }
}

function storeTheme(theme: Theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // The theme still changes; it is only not kept after a reload.
  }
}

/** The color theme of the page. It follows the system theme until the user chooses one. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
  )
  // Keeps the user's choice for this visit when localStorage is not available.
  const chosenRef = useRef(false)

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    const systemLight = window.matchMedia('(prefers-color-scheme: light)')
    const onChange = () => {
      if (chosenRef.current || hasStoredTheme()) return
      setTheme(systemLight.matches ? 'light' : 'dark')
    }
    systemLight.addEventListener('change', onChange)
    return () => systemLight.removeEventListener('change', onChange)
  }, [])

  const toggleTheme = useCallback(() => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    chosenRef.current = true
    storeTheme(next)
    setTheme(next)
  }, [theme])

  return { theme, toggleTheme }
}
