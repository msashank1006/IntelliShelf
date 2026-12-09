import { BookOpenCheck, Compass, Sparkles } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { cn } from '@/utils/cn'

export interface DashboardSubNavItem {
  label: string
  mobileLabel: string
  to: string
  end?: boolean
  icon: typeof Sparkles
}

const DEFAULT_DASHBOARD_TABS: DashboardSubNavItem[] = [
  {
    label: 'Overview',
    mobileLabel: 'Overview',
    to: '/student/dashboard',
    end: true,
    icon: Sparkles,
  },
  {
    label: 'Continue Reading',
    mobileLabel: 'Reading',
    to: '/student/dashboard/reading',
    icon: BookOpenCheck,
  },
  {
    label: 'Discover Collections',
    mobileLabel: 'Collections',
    to: '/student/dashboard/collections',
    icon: Compass,
  },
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
        'grid grid-cols-3 gap-1 rounded-2xl border border-[var(--is-border)] bg-[var(--is-surface)] p-1 shadow-xs sm:inline-flex sm:items-center sm:gap-1.5 sm:p-1.5',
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
            aria-label={tab.label}
            className={({ isActive }) =>
              cn(
                'inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-[11px] font-semibold transition-colors sm:px-3.5 sm:py-2 sm:text-xs',
                isActive
                  ? 'bg-[#0B3528] text-[#F5EDDF] shadow-xs dark:bg-[#D4A64F] dark:text-[#0B3528]'
                  : 'text-[var(--is-text-secondary)] hover:bg-[var(--is-surface-muted)] hover:text-[var(--is-text)]',
              )
            }
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">{tab.mobileLabel}</span>
            <span className="hidden sm:inline">{tab.label}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}
