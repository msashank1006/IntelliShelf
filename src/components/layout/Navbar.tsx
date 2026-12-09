import { useState } from 'react'
import { LayoutDashboard, LogOut, Menu, Shield, UserRound, X } from 'lucide-react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Container } from '@/components/layout/Container'
import { BrandMark, Button, ThemeToggle } from '@/components/ui'
import { env, isSupabaseConfigured } from '@/config/env'
import { PRIMARY_NAV_ITEMS } from '@/config/navigation'
import { useAuthStore } from '@/stores/useAuthStore'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { cn } from '@/utils/cn'

/**
 * Primary public navigation bar with responsive mobile drawer, theme switcher,
 * session-aware account controls, and optional explicit local demo shortcuts.
 */
export function Navbar() {
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const demoRole = useLibraryStore((state) => state.demoRole)
  const clearUserSessionData = useLibraryStore((state) => state.clearUserSessionData)

  const supabaseReady = isSupabaseConfigured()
  const authSession = useAuthStore((state) => state.session)
  const authUser = useAuthStore((state) => state.user)
  const authRole = useAuthStore((state) => state.role)
  const authProfile = useAuthStore((state) => state.profile)
  const signOutAuth = useAuthStore((state) => state.signOut)

  const isAuthenticated = Boolean(supabaseReady && authSession && authUser)
  const showExplicitDemo = !supabaseReady && env.enableLocalDemoMode

  const displayName =
    authProfile?.full_name ||
    (typeof authUser?.user_metadata?.full_name === 'string'
      ? authUser.user_metadata.full_name
      : '') ||
    authUser?.email?.split('@')[0] ||
    'Member'
  const firstName = displayName.split(' ')[0]
  const dashboardPath = authRole === 'librarian' ? '/admin/dashboard' : '/student/dashboard'
  const settingsPath = authRole === 'librarian' ? '/admin/settings' : '/student/settings'

  const handlePublicLogout = async () => {
    setMobileOpen(false)
    clearUserSessionData()
    await signOutAuth()
    navigate('/', { replace: true })
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#1E4F3D] bg-[#0B3528] text-[#F5EDDF] shadow-sm">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#D4A64F] focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#0B3528]"
      >
        Skip to content
      </a>

      <Container size="xl">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg focus-visible:outline-offset-4"
            aria-label="IntelliShelf Home"
          >
            <BrandMark tone="dark" />
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
            {PRIMARY_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'inline-flex items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150',
                    isActive
                      ? 'bg-[#D4A64F]/20 text-[#E1B86A]'
                      : 'text-[#D4DFD5] hover:bg-white/10 hover:text-[#F5EDDF]',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle tone="emerald" />

            {isAuthenticated ? (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  to={settingsPath}
                  aria-label="Authenticated profile"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#285A48] bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-[#F5EDDF] transition-colors hover:bg-white/15"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#D4A64F] text-[11px] font-bold text-[#0B3528]">
                    {firstName.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="max-w-24 truncate">{firstName}</span>
                </Link>
                <Link to={dashboardPath}>
                  <Button variant="secondary" size="sm">
                    <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Dashboard</span>
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-[#285A48] bg-white/8 text-[#F5EDDF] hover:border-[#D4A64F] hover:bg-white/15"
                  onClick={() => void handlePublicLogout()}
                  aria-label="Logout"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Logout</span>
                </Button>
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                {showExplicitDemo ? (
                  <Link
                    to={demoRole === 'librarian' ? '/admin/dashboard' : '/student/dashboard'}
                    className="hidden md:inline-flex"
                  >
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-[#E1B86A] hover:bg-white/10 hover:text-[#F5EDDF]"
                    >
                      {demoRole === 'librarian' ? (
                        <>
                          <Shield className="h-3.5 w-3.5 text-[#E1B86A]" aria-hidden="true" />
                          <span>Librarian Demo</span>
                        </>
                      ) : (
                        <>
                          <UserRound className="h-3.5 w-3.5 text-[#E1B86A]" aria-hidden="true" />
                          <span>Student Demo</span>
                        </>
                      )}
                    </Button>
                  </Link>
                ) : null}
                <Link to="/login">
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-[#285A48] bg-white/8 text-[#F5EDDF] hover:border-[#D4A64F] hover:bg-white/15"
                  >
                    Login
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="secondary" size="sm">
                    Get Started
                  </Button>
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#285A48] bg-white/10 text-[#F5EDDF] transition-colors hover:bg-white/15 lg:hidden"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileOpen ? (
          <nav
            id="mobile-navigation"
            aria-label="Mobile navigation"
            className="border-t border-[#1E4F3D] py-3 lg:hidden"
          >
            <div className="flex flex-col gap-1">
              {PRIMARY_NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-[#D4A64F]/20 text-[#E1B86A]'
                        : 'text-[#D4DFD5] hover:bg-white/10 hover:text-[#F5EDDF]',
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              {isAuthenticated ? (
                <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[var(--is-border)] pt-3">
                  <Link
                    to={settingsPath}
                    onClick={() => setMobileOpen(false)}
                    className="col-span-2 flex items-center gap-2 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] px-3 py-2 text-xs font-semibold text-[var(--is-text)]"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-blue text-[11px] font-bold text-white">
                      {firstName.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="truncate">{displayName}</span>
                  </Link>
                  <Link to={dashboardPath} onClick={() => setMobileOpen(false)}>
                    <Button variant="primary" size="sm" className="w-full">
                      <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Dashboard</span>
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => void handlePublicLogout()}
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Logout</span>
                  </Button>
                </div>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[var(--is-border)] pt-3">
                  {showExplicitDemo ? (
                    <>
                      <Link to="/student/dashboard" onClick={() => setMobileOpen(false)}>
                        <Button variant="secondary" size="sm" className="w-full">
                          Student Portal
                        </Button>
                      </Link>
                      <Link to="/admin/dashboard" onClick={() => setMobileOpen(false)}>
                        <Button variant="outline" size="sm" className="w-full">
                          Librarian Portal
                        </Button>
                      </Link>
                    </>
                  ) : null}
                  <Link to="/login" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" size="sm" className="w-full">
                      Login
                    </Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)}>
                    <Button variant="primary" size="sm" className="w-full">
                      Get Started
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </nav>
        ) : null}
      </Container>
    </header>
  )
}
