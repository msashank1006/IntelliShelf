import { useEffect } from 'react'
import { getSystemTheme, useThemeStore } from '@/stores/useThemeStore'

/**
 * Subscribes to OS color-scheme changes and keeps document theme attributes synchronized.
 */
export function useThemeSync(): void {
  const setSystemTheme = useThemeStore((state) => state.setSystemTheme)
  const resolvedTheme = useThemeStore((state) => state.resolvedTheme)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolvedTheme === 'dark')
    document.documentElement.dataset.theme = resolvedTheme
  }, [resolvedTheme])

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') {
      return undefined
    }
    setSystemTheme(getSystemTheme())
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemTheme(event.matches ? 'dark' : 'light')
    }
    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [setSystemTheme])
}

/**
 * Convenience hook for reading and updating the active IntelliShelf theme.
 */
export function useTheme() {
  const theme = useThemeStore((state) => state.theme)
  const resolvedTheme = useThemeStore((state) => state.resolvedTheme)
  const setTheme = useThemeStore((state) => state.setTheme)
  const toggleTheme = useThemeStore((state) => state.toggleTheme)

  return { theme, resolvedTheme, setTheme, toggleTheme }
}
