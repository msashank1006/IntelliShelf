import { Link } from 'react-router-dom'
import { Container } from '@/components/layout/Container'
import { BrandMark } from '@/components/ui'
import { env } from '@/config/env'
import { FOOTER_NAV_ITEMS } from '@/config/navigation'

/**
 * Application footer displaying IntelliShelf navigation links and environment status.
 */
export function Footer() {
  return (
    <footer className="border-t border-[var(--is-border)] bg-[var(--is-surface)] py-8">
      <Container>
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex flex-col gap-2">
            <BrandMark showTagline />
            <p className="text-xs text-[var(--is-text-muted)]">
              AI-Powered Smart Library Management and Navigation System · Phase 1 Foundation
            </p>
          </div>

          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5">
            {FOOTER_NAV_ITEMS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="text-sm font-medium text-[var(--is-text-muted)] transition-colors hover:text-[var(--is-text)]"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-6 flex flex-col justify-between gap-2 border-t border-[var(--is-border)] pt-5 text-xs text-[var(--is-text-muted)] sm:flex-row sm:items-center">
          <span>
            {env.appName} — {env.appTagline}
          </span>
          <span>Environment: {env.appEnv}</span>
        </div>
      </Container>
    </footer>
  )
}
