import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { useThemeStore } from '@/stores/useThemeStore'

describe('ThemeToggle', () => {
  beforeEach(() => {
    window.localStorage.clear()
    useThemeStore.setState({
      theme: 'light',
      systemTheme: 'light',
      resolvedTheme: 'light',
    })
  })

  it('switches active theme preference when buttons are clicked', async () => {
    const user = userEvent.setup()
    render(<ThemeToggle />)

    const darkButton = screen.getByRole('button', { name: 'Dark theme' })
    await user.click(darkButton)

    expect(darkButton).toHaveAttribute('aria-pressed', 'true')
    expect(useThemeStore.getState().resolvedTheme).toBe('dark')
  })
})
