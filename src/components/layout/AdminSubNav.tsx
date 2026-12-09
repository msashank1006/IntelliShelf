import { NavLink } from 'react-router-dom'
import { cn } from '@/utils/cn'

export interface AdminSubNavTab {
  label: string
  to: string
}

/**
 * Contextual sub-navigation tabs uniting related Librarian Portal sections.
 */
export function AdminSubNav({ tabs }: { tabs: AdminSubNavTab[] }) {
  return (
    <nav
      aria-label="Section sub-navigation"
      className="flex flex-wrap gap-2 border-b border-[var(--is-border)] pb-3"
    >
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            cn(
              'rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors',
              isActive
                ? 'border-brand-blue bg-brand-blue text-white'
                : 'border-[var(--is-border)] bg-[var(--is-surface)] text-[var(--is-text-secondary)] hover:bg-[var(--is-surface-muted)]',
            )
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  )
}
