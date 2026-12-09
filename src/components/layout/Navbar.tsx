import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { Container } from '@/components/layout/Container'
import { Badge, BrandMark, ThemeToggle } from '@/components/ui'
import { PRIMARY_NAV_ITEMS } from '@/config/navigation'
import { cn } from '@/utils/cn'

/**
 * Sticky application navigation bar with responsive mobile drawer and theme selector.
 */
export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--is-border)] bg-[var(--is-surface)]/85 backdrop-blur-md">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-brand-blue focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to content
      </a>

      <Container>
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
                    'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors duration-150',
                    isActive
                      ? 'bg-[var(--is-surface-muted)] text-[var(--is-text)]'
                      : 'text-[var(--is-text-muted)] hover:bg-[var(--is-surface-muted)]/60 hover:text-[var(--is-text)]',
                  )
                }
              >
                <span>{item.label}</span>
                {item.badge ? <Badge variant="neutral">{item.badge}</Badge> : null}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <Badge variant="teal" className="hidden sm:inline-flex">
              Phase 1 · Foundation
            </Badge>
            <ThemeToggle />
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
                      'flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-[var(--is-surface-muted)] text-[var(--is-text)]'
                        : 'text-[var(--is-text-muted)] hover:bg-[var(--is-surface-muted)]/60 hover:text-[var(--is-text)]',
                    )
                  }
                >
                  <span>{item.label}</span>
                  {item.badge ? <Badge variant="neutral">{item.badge}</Badge> : null}
                </NavLink>
              ))}
            </div>
          </nav>
        ) : null}
      </Container>
    </header>
  )
}
