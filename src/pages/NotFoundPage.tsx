import { ArrowLeft, BookOpen, Compass } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Container } from '@/components/layout'
import { Badge, Button, Card } from '@/components/ui'

/**
 * Page 7 — Library-themed 404 fallback route.
 */
export function NotFoundPage() {
  return (
    <Container size="md" className="py-12">
      <Card className="flex flex-col items-start gap-5 p-8 sm:p-10">
        <Badge variant="warning">404 · Unmapped Shelf</Badge>

        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-navy text-brand-cyan">
            <Compass className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
              This aisle does not exist in IntelliShelf
            </h1>
            <p className="mt-1 text-sm text-[var(--is-text-muted)]">
              The URL you requested could not be matched to any floor, rack, or portal route.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link to="/">
            <Button variant="primary">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Return Home</span>
            </Button>
          </Link>
          <Link to="/explore">
            <Button variant="outline">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>Explore Books</span>
            </Button>
          </Link>
        </div>
      </Card>
    </Container>
  )
}
