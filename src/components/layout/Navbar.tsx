import { useState } from 'react'
import { Menu, Shield, UserRound, X } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { Container } from '@/components/layout/Container'
import { BrandMark, Button, ThemeToggle } from '@/components/ui'
import { PRIMARY_NAV_ITEMS } from '@/config/navigation'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { cn } from '@/utils/cn'

/**
 * Primary public navigation bar with responsive mobile drawer, theme switcher, and portal access.
 */
export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const demoRole = useLibraryStore((state) => state.demoRole)

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--is-border)] bg-[var(--is-surface)]/90 backdrop-blur-md">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-brand-blue focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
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
            <BrandMark />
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
                      ? 'bg-[var(--is-surface-muted)] text-[var(--is-text)]'
                      : 'text-[var(--is-text-muted)] hover:bg-[var(--is-surface-muted)]/60 hover:text-[var(--is-text)]',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />

            <div className="hidden items-center gap-2 sm:flex">
              <Link
                to={demoRole === 'librarian' ? '/admin/dashboard' : '/student/dashboard'}
                className="hidden md:inline-flex"
              >
                <Button variant="ghost" size="sm">
                  {demoRole === 'librarian' ? (
                    <>
                      <Shield className="h-3.5 w-3.5 text-brand-teal" aria-hidden="true" />
                      <span>Librarian Demo</span>
                    </>
                  ) : (
                    <>
                      <UserRound className="h-3.5 w-3.5 text-brand-blue" aria-hidden="true" />
                      <span>Student Demo</span>
                    </>
                  )}
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="outline" size="sm">
                  Login
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">
                  Get Started
                </Button>
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--is-border)] bg-[var(--is-surface)] text-[var(--is-text)] transition-colors hover:bg-[var(--is-surface-muted)] lg:hidden"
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
            className="border-t border-[var(--is-border)] py-3 lg:hidden"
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
                        ? 'bg-[var(--is-surface-muted)] text-[var(--is-text)]'
                        : 'text-[var(--is-text-muted)] hover:bg-[var(--is-surface-muted)]/60 hover:text-[var(--is-text)]',
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[var(--is-border)] pt-3">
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
            </div>
          </nav>
        ) : null}
      </Container>
    </header>
  )
}
