import { BookOpenCheck, Compass, Sparkles } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { cn } from '@/utils/cn'

export interface DashboardSubNavItem {
  label: string
  to: string
  end?: boolean
  icon: typeof Sparkles
}

const DEFAULT_DASHBOARD_TABS: DashboardSubNavItem[] = [
  { label: 'Overview', to: '/student/dashboard', end: true, icon: Sparkles },
  { label: 'Continue Reading', to: '/student/dashboard/reading', icon: BookOpenCheck },
  { label: 'Discover Collections', to: '/student/dashboard/collections', icon: Compass },
]

/**
 * Contextual Dashboard sub-navigation uniting Overview, Continue Reading, and Discover Collections
 * across mobile viewports and collapsed sidebar mode.
 */
export function DashboardSubNav({
  tabs = DEFAULT_DASHBOARD_TABS,
  className,
}: {
  tabs?: DashboardSubNavItem[]
  className?: string
}) {
  return (
    <nav
      aria-label="Dashboard sections"
      className={cn(
        'scrollbar-none flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-[var(--is-border)] bg-[var(--is-surface)] p-1.5 shadow-xs',
        className,
      )}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              cn(
                'inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors',
                isActive
                  ? 'bg-brand-navy text-white shadow-xs dark:bg-brand-blue'
                  : 'text-[var(--is-text-secondary)] hover:bg-[var(--is-surface-muted)] hover:text-[var(--is-text)]',
              )
            }
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{tab.label}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}
