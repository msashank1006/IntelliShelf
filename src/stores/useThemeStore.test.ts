import { beforeEach, describe, expect, it } from 'vitest'
import { THEME_STORAGE_KEY, useThemeStore } from '@/stores/useThemeStore'

describe('useThemeStore', () => {
  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.classList.remove('dark')
    useThemeStore.setState({
      theme: 'system',
      systemTheme: 'light',
      resolvedTheme: 'light',
    })
  })

  it('updates resolvedTheme and document class when setTheme is called', () => {
    useThemeStore.getState().setTheme('dark')

    expect(useThemeStore.getState().theme).toBe('dark')
    expect(useThemeStore.getState().resolvedTheme).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
  })

  it('toggles between light and dark themes', () => {
    useThemeStore.getState().setTheme('light')
    useThemeStore.getState().toggleTheme()
    expect(useThemeStore.getState().resolvedTheme).toBe('dark')

    useThemeStore.getState().toggleTheme()
    expect(useThemeStore.getState().resolvedTheme).toBe('light')
  })
})
