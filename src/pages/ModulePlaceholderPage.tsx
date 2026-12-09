import type { ElementType } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Container, PageHeader } from '@/components/layout'
import {
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  type BadgeVariant,
} from '@/components/ui'

export interface ModulePlaceholderPageProps {
  badge: string
  badgeVariant?: BadgeVariant
  title: string
  description: string
  featureDirectory: string
  icon: ElementType
}

/**
 * Reusable Phase 1 placeholder view validating feature routing and shared layout shells.
 */
export function ModulePlaceholderPage({
  badge,
  badgeVariant = 'blue',
  title,
  description,
  featureDirectory,
  icon: Icon,
}: ModulePlaceholderPageProps) {
  return (
    <Container className="space-y-8">
      <PageHeader
        badge={badge}
        badgeVariant={badgeVariant}
        title={title}
        description={description}
        actions={
          <Link to="/">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Foundation</span>
            </Button>
          </Link>
        }
      />

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Icon className="h-4 w-4 text-brand-teal dark:text-brand-cyan" aria-hidden="true" />
            <CardTitle>Reserved Feature Module</CardTitle>
          </div>
          <CardDescription>
            Domain components, state slices, and services for this module will reside under{' '}
            <code>{featureDirectory}</code>.
          </CardDescription>
        </CardHeader>
      </Card>
    </Container>
  )
}
