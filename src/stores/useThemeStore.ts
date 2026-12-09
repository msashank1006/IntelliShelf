import { create } from 'zustand'
import type { ResolvedTheme, ThemePreference } from '@/types/theme'

export const THEME_STORAGE_KEY = 'intellishelf-theme'

export function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light'
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function resolveThemePreference(
  preference: ThemePreference,
  systemTheme: ResolvedTheme,
): ResolvedTheme {
  return preference === 'system' ? systemTheme : preference
}

function getInitialPreference(): ThemePreference {
  if (typeof window === 'undefined') {
    return 'system'
  }
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (stored === 'light' || stored === 'dark' || stored === 'system') {
      return stored
    }
  } catch {
    // Ignore storage read errors
  }
  return 'system'
}

function applyThemeToDocument(resolved: ResolvedTheme): void {
  if (typeof document === 'undefined') {
    return
  }
  const root = document.documentElement
  root.classList.toggle('dark', resolved === 'dark')
  root.dataset.theme = resolved
}

export interface ThemeState {
  theme: ThemePreference
  systemTheme: ResolvedTheme
  resolvedTheme: ResolvedTheme
  setTheme: (theme: ThemePreference) => void
  setSystemTheme: (systemTheme: ResolvedTheme) => void
  toggleTheme: () => void
}

const initialPreference = getInitialPreference()
const initialSystem = getSystemTheme()

/**
 * Global Zustand store for IntelliShelf light/dark/system theme state.
 */
export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: initialPreference,
  systemTheme: initialSystem,
  resolvedTheme: resolveThemePreference(initialPreference, initialSystem),
  setTheme: (nextTheme) => {
    const resolved = resolveThemePreference(nextTheme, get().systemTheme)
    applyThemeToDocument(resolved)
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme)
    } catch {
      // Ignore storage write errors
    }
    set({ theme: nextTheme, resolvedTheme: resolved })
  },
  setSystemTheme: (nextSystem) => {
    const resolved = resolveThemePreference(get().theme, nextSystem)
    applyThemeToDocument(resolved)
    set({ systemTheme: nextSystem, resolvedTheme: resolved })
  },
  toggleTheme: () => {
    const nextTheme: ThemePreference = get().resolvedTheme === 'dark' ? 'light' : 'dark'
    get().setTheme(nextTheme)
  },
}))
