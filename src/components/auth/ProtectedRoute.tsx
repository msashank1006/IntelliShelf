import type { ReactNode } from 'react'
import { ShieldAlert } from 'lucide-react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { Container } from '@/components/layout'
import { Button, Card, Skeleton } from '@/components/ui'
import { isSupabaseConfigured } from '@/config/env'
import { useAuthStore } from '@/stores/useAuthStore'
import type { AppRole } from '@/types/database'

interface ProtectedRouteProps {
  children: ReactNode
  requiredRole?: AppRole
}

/**
 * Protects authenticated routes using Supabase session & verified PostgreSQL role claims.
 * Note: Database security is enforced authoritatively by Supabase Row Level Security; this
 * component coordinates UX redirects, loading states, and clear 403 views.
 */
export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const location = useLocation()
  const supabaseEnabled = isSupabaseConfigured()
  const session = useAuthStore((s) => s.session)
  const role = useAuthStore((s) => s.role)
  const loading = useAuthStore((s) => s.loading)
  const initialized = useAuthStore((s) => s.initialized)
  const signingOut = useAuthStore((s) => s.signingOut)

  // Before Supabase .env.local credentials are provisioned, local frontend routes remain inspectable
  if (!supabaseEnabled) {
    return <>{children}</>
  }

  if (signingOut) {
    return null
  }

  // Wait for Supabase session restoration before allowing redirects
  if (!initialized || (loading && !session)) {
    return (
      <Container size="xl" className="space-y-4 py-12">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-64 w-full" />
      </Container>
    )
  }

  if (!session) {
    const loginPath = requiredRole === 'librarian' ? '/admin/login' : '/login'
    return (
      <Navigate to={loginPath} state={{ from: `${location.pathname}${location.search}` }} replace />
    )
  }

  if (requiredRole === 'librarian' && role !== 'librarian') {
    return (
      <Container size="md" className="py-16">
        <Card className="mx-auto max-w-md space-y-4 p-6 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-brand-error" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-[var(--is-text)]">
            Librarian Authorization Required
          </h1>
          <p className="text-sm text-[var(--is-text-muted)]">
            Your signed-in account holds <strong>{role ?? 'student'}</strong> privileges and cannot
            access administration routes. Privileged accounts must be provisioned by a system
            administrator.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link to="/student/dashboard">
              <Button variant="primary">Open Student Dashboard</Button>
            </Link>
            <Link to="/">
              <Button variant="outline">Public Home</Button>
            </Link>
          </div>
        </Card>
      </Container>
    )
  }

  return <>{children}</>
}
