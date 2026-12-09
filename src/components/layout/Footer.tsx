import { Link } from 'react-router-dom'
import { Container } from '@/components/layout/Container'
import { BrandMark } from '@/components/ui'
import { env, isSupabaseConfigured } from '@/config/env'
import { FOOTER_PORTAL_ITEMS, FOOTER_PUBLIC_ITEMS } from '@/config/navigation'
import { useAuthStore } from '@/stores/useAuthStore'

/**
 * Public footer presenting navigation links, portal shortcuts, and runtime backend status.
 */
export function Footer() {
  const supabaseReady = isSupabaseConfigured()
  const authSession = useAuthStore((state) => state.session)
  const authRole = useAuthStore((state) => state.role)
  const isAuthenticated = Boolean(supabaseReady && authSession)
  const showExplicitDemo = !supabaseReady && env.enableLocalDemoMode

  return (
    <footer className="border-t border-[var(--is-border)] bg-[var(--is-surface)] py-10">
      <Container size="xl">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-3">
            <BrandMark />
            <p className="text-sm font-medium text-[var(--is-text-secondary)]">{env.appTagline}</p>
            <p className="max-w-sm text-xs leading-relaxed text-[var(--is-text-muted)]">
              {supabaseReady
                ? 'Powered by Supabase PostgreSQL, Row Level Security, live Realtime inventory, and Gemini 3.5 Flash-Lite catalog intelligence.'
                : 'Frontend preview running on local catalog, layout, and circulation datasets.'}
            </p>
          </div>

          <nav aria-label="Public links" className="space-y-2.5">
            <h3 className="font-display text-xs font-semibold tracking-wider text-[var(--is-text-muted)] uppercase">
              Platform
            </h3>
            <ul className="space-y-2">
              {FOOTER_PUBLIC_ITEMS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-sm text-[var(--is-text-secondary)] transition-colors hover:text-brand-blue dark:hover:text-brand-cyan"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Portal shortcuts" className="space-y-2.5">
            <h3 className="font-display text-xs font-semibold tracking-wider text-[var(--is-text-muted)] uppercase">
              {showExplicitDemo ? 'Demonstration Portals' : 'Library Portals'}
            </h3>
            <ul className="space-y-2">
              {isAuthenticated ? (
                <>
                  <li>
                    <Link
                      to={authRole === 'librarian' ? '/admin/dashboard' : '/student/dashboard'}
                      className="text-sm text-[var(--is-text-secondary)] transition-colors hover:text-brand-blue dark:hover:text-brand-cyan"
                    >
                      My Dashboard
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/student/scan"
                      className="text-sm text-[var(--is-text-secondary)] transition-colors hover:text-brand-blue dark:hover:text-brand-cyan"
                    >
                      QR Scanner
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/navigate"
                      className="text-sm text-[var(--is-text-secondary)] transition-colors hover:text-brand-blue dark:hover:text-brand-cyan"
                    >
                      3D Library Navigation
                    </Link>
                  </li>
                </>
              ) : (
                FOOTER_PORTAL_ITEMS.filter((item) =>
                  showExplicitDemo ? true : !item.label.includes('Demo'),
                )
                  .concat(
                    showExplicitDemo
                      ? []
                      : [
                          { label: 'Sign In', to: '/login' },
                          { label: 'Create Student Account', to: '/register' },
                        ],
                  )
                  .map((item) => (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        className="text-sm text-[var(--is-text-secondary)] transition-colors hover:text-brand-blue dark:hover:text-brand-cyan"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))
              )}
            </ul>
          </nav>
        </div>

        <div className="mt-8 flex flex-col justify-between gap-2 border-t border-[var(--is-border)] pt-6 text-xs text-[var(--is-text-muted)] sm:flex-row sm:items-center">
          <span>{env.appName} — AI-Powered Smart Library Management and Navigation System</span>
          <span>
            {supabaseReady
              ? 'Supabase PostgreSQL & Auth Active · Role-based RLS enforced'
              : 'Demonstration dataset active · No external personal data stored'}
          </span>
        </div>
      </Container>
    </footer>
  )
}
