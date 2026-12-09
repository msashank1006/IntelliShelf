import type { ReactNode } from 'react'
import { Badge, type BadgeVariant } from '@/components/ui'

export interface PageHeaderProps {
  badge?: string
  badgeVariant?: BadgeVariant
  title: string
  description: string
  actions?: ReactNode
}

/**
 * Consistent editorial header section for routed views.
 */
export function PageHeader({
  badge,
  badgeVariant = 'teal',
  title,
  description,
  actions,
}: PageHeaderProps) {
  return (
    <div className="flex flex-col justify-between gap-6 border-b border-[var(--is-border)] pb-8 md:flex-row md:items-end">
      <div className="max-w-2xl space-y-3">
        {badge ? <Badge variant={badgeVariant}>{badge}</Badge> : null}
        <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--is-text)] sm:text-4xl">
          {title}
        </h1>
        <p className="text-base leading-relaxed text-[var(--is-text-muted)]">{description}</p>
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-3">{actions}</div> : null}
    </div>
  )
}
