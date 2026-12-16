import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as envModule from '@/config/env'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { useAuthStore } from '@/stores/useAuthStore'

describe('ProtectedRoute authorization checks', () => {
  beforeEach(() => {
    vi.spyOn(envModule, 'isSupabaseConfigured').mockReturnValue(true)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    useAuthStore.setState({
      session: null,
      user: null,
      role: null,
      loading: false,
      initialized: true,
    })
  })

  it('redirects unauthenticated users to /login when Supabase Auth is active', () => {
    useAuthStore.setState({
      session: null,
      user: null,
      role: null,
      loading: false,
      initialized: true,
    })

    render(
      <MemoryRouter initialEntries={['/student/dashboard']}>
        <Routes>
          <Route path="/login" element={<div>Login Gate</div>} />
          <Route
            path="/student/dashboard"
            element={
              <ProtectedRoute requiredRole="student">
                <div>Student Secret</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('Login Gate')).toBeInTheDocument()
    expect(screen.queryByText('Student Secret')).not.toBeInTheDocument()
  })

  it('blocks student sessions from accessing librarian administration routes', () => {
    useAuthStore.setState({
      session: { access_token: 'tok', user: { id: 'u1' } } as never,
      user: { id: 'u1' } as never,
      role: 'student',
      loading: false,
      initialized: true,
    })

    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <Routes>
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute requiredRole="librarian">
                <div>Admin Console</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('Librarian Authorization Required')).toBeInTheDocument()
    expect(screen.queryByText('Admin Console')).not.toBeInTheDocument()
  })

  it('waits for auth initialization before redirecting and avoids unmounting on background token refresh', () => {
    useAuthStore.setState({
      session: null,
      user: null,
      role: null,
      loading: true,
      initialized: false,
    })

    const { rerender } = render(
      <MemoryRouter initialEntries={['/student/dashboard']}>
        <Routes>
          <Route path="/login" element={<div>Login Gate</div>} />
          <Route
            path="/student/dashboard"
            element={
              <ProtectedRoute requiredRole="student">
                <div>Student Secret</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    )

    // Still initializing -> never redirects prematurely
    expect(screen.queryByText('Login Gate')).not.toBeInTheDocument()

    // Background token refresh while signed in keeps mounted content visible
    useAuthStore.setState({
      session: { access_token: 'tok-refreshed', user: { id: 'u1' } } as never,
      user: { id: 'u1' } as never,
      role: 'student',
      loading: true,
      initialized: true,
    })

    rerender(
      <MemoryRouter initialEntries={['/student/dashboard']}>
        <Routes>
          <Route path="/login" element={<div>Login Gate</div>} />
          <Route
            path="/student/dashboard"
            element={
              <ProtectedRoute requiredRole="student">
                <div>Student Secret</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('Student Secret')).toBeInTheDocument()
    expect(screen.queryByText('Login Gate')).not.toBeInTheDocument()
  })

  it('redirects unauthenticated librarian routes to /admin/login instead of student /login', () => {
    useAuthStore.setState({
      session: null,
      user: null,
      role: null,
      loading: false,
      initialized: true,
    })

    render(
      <MemoryRouter initialEntries={['/admin/dashboard']}>
        <Routes>
          <Route path="/admin/login" element={<div>Staff Login Gate</div>} />
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute requiredRole="librarian">
                <div>Admin Console</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('Staff Login Gate')).toBeInTheDocument()
    expect(screen.queryByText('Admin Console')).not.toBeInTheDocument()
  })
})
