import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as envModule from '@/config/env'
import { Navbar } from '@/components/layout/Navbar'
import { useAuthStore } from '@/stores/useAuthStore'

describe('Navbar session-aware navigation controls', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    useAuthStore.setState({
      session: null,
      user: null,
      role: null,
      profile: null,
      loading: false,
      initialized: true,
    })
  })

  it('replaces Login, Get Started, and Student Demo with user profile, Dashboard, and Logout when signed in', () => {
    vi.spyOn(envModule, 'isSupabaseConfigured').mockReturnValue(true)
    useAuthStore.setState({
      session: { access_token: 'tok', user: { id: 'u1', email: 'a@test.edu' } } as never,
      user: {
        id: 'u1',
        email: 'a@test.edu',
        user_metadata: { full_name: 'Aarav Student' },
      } as never,
      role: 'student',
      profile: {
        id: 'u1',
        full_name: 'Aarav Student',
        email: 'a@test.edu',
        avatar_url: null,
        created_at: '',
        updated_at: '',
      },
      loading: false,
      initialized: true,
    })

    render(
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>,
    )

    expect(screen.getByText('Aarav')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute(
      'href',
      '/student/dashboard',
    )
    expect(screen.getByRole('button', { name: 'Logout' })).toBeInTheDocument()
    expect(screen.queryByText('Student Demo')).not.toBeInTheDocument()
    expect(screen.queryByText('Login')).not.toBeInTheDocument()
    expect(screen.queryByText('Get Started')).not.toBeInTheDocument()
  })

  it('hides Student Demo when Supabase is configured and signed out', () => {
    vi.spyOn(envModule, 'isSupabaseConfigured').mockReturnValue(true)

    render(
      <MemoryRouter>
        <Navbar />
      </MemoryRouter>,
    )

    expect(screen.getByText('Login')).toBeInTheDocument()
    expect(screen.getByText('Get Started')).toBeInTheDocument()
    expect(screen.queryByText('Student Demo')).not.toBeInTheDocument()
  })
})
