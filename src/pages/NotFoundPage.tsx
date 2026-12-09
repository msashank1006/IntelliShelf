import { ArrowLeft, Compass } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Container } from '@/components/layout'
import { Badge, Button, Card } from '@/components/ui'

/**
 * Fallback view for unmatched client-side routes.
 */
export function NotFoundPage() {
  return (
    <Container size="md" className="py-12">
      <Card className="flex flex-col items-start gap-4 p-8">
        <Badge variant="neutral">404 · Route Not Found</Badge>
        <div className="flex items-center gap-2.5">
          <Compass className="h-5 w-5 text-brand-teal dark:text-brand-cyan" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-[var(--is-text)]">Aisle not found</h1>
        </div>
        <p className="text-sm leading-relaxed text-[var(--is-text-muted)]">
          The requested path is not part of the Phase 1 IntelliShelf routing foundation. Return to
          the foundation overview to inspect active modules.
        </p>
        <Link to="/">
          <Button variant="primary">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Return to Foundation</span>
          </Button>
        </Link>
      </Card>
    </Container>
  )
}
