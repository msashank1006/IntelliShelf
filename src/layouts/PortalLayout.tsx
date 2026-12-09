import { useState, type ElementType, type FormEvent } from 'react'
import {
  Bell,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Shield,
  UserRound,
  X,
} from 'lucide-react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Badge, BrandMark, Button, ThemeToggle } from '@/components/ui'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { cn } from '@/utils/cn'

export interface PortalNavItem {
  label: string
  to: string
  icon: ElementType
  badgeCount?: number
}

export interface PortalLayoutProps {
  portalTitle: string
  portalKind: 'student' | 'librarian'
  navItems: PortalNavItem[]
  defaultCollapsed?: boolean
}

/**
 * Shared responsive shell for the Student and Librarian portals with slim collapsible sidebar and smart header.
 */
export function PortalLayout({
  portalTitle,
  portalKind,
  navItems,
  defaultCollapsed = false,
}: PortalLayoutProps) {
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(defaultCollapsed)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const students = useLibraryStore((state) => state.students)
  const activeStudentId = useLibraryStore((state) => state.activeStudentId)
  const notifications = useLibraryStore((state) => state.notifications)
  const setDemoRole = useLibraryStore((state) => state.setDemoRole)

  const activeStudent = students.find((s) => s.id === activeStudentId) ?? students[0]
  const unreadCount = notifications.filter((n) => n.studentId === activeStudentId && !n.read).length

  const handleSearch = (event: FormEvent) => {
    event.preventDefault()
    navigate(
      searchQuery.trim() ? `/explore?q=${encodeURIComponent(searchQuery.trim())}` : '/explore',
    )
  }

  return (
    <div className="flex min-h-screen overflow-x-clip bg-[var(--is-bg)] text-[var(--is-text)]">
      {/* Desktop Sidebar */}
      <aside
        aria-label={`${portalTitle} navigation`}
        className={cn(
          'hidden shrink-0 flex-col justify-between border-r border-[var(--is-border)] bg-[var(--is-surface)] transition-[width] duration-200 lg:flex',
          collapsed ? 'w-[74px]' : 'w-60',
        )}
      >
        <div>
          <div className="flex h-16 items-center justify-between border-b border-[var(--is-border)] px-3.5">
            <Link to="/" className="overflow-hidden" aria-label="IntelliShelf Home">
              <BrandMark variant={collapsed ? 'compact' : 'full'} />
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="cursor-pointer rounded-lg p-1.5 text-[var(--is-text-muted)] hover:bg-[var(--is-surface-muted)] hover:text-[var(--is-text)]"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <nav className="space-y-1 p-2.5">
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    cn(
                      'group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-brand-blue/10 text-brand-blue dark:bg-brand-cyan/15 dark:text-brand-cyan'
                        : 'text-[var(--is-text-secondary)] hover:bg-[var(--is-surface-muted)] hover:text-[var(--is-text)]',
                      collapsed && 'justify-center px-2',
                    )
                  }
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {!collapsed ? <span>{item.label}</span> : null}
                  </span>
                  {!collapsed && item.badgeCount && item.badgeCount > 0 ? (
                    <Badge variant="blue">{item.badgeCount}</Badge>
                  ) : null}
                </NavLink>
              )
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-[var(--is-border)] p-3">
          <Link
            to={portalKind === 'student' ? '/student/settings' : '/admin/settings'}
            title={portalKind === 'student' ? activeStudent.name : 'Librarian Demo'}
            className={cn(
              'flex items-center gap-2.5 rounded-xl bg-[var(--is-surface-muted)] p-2 transition-colors hover:bg-[var(--is-surface-soft)]',
              collapsed && 'justify-center',
            )}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-blue text-xs font-bold text-white">
              {portalKind === 'student' ? activeStudent.name.slice(0, 1) : 'L'}
            </span>
            {!collapsed ? (
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[var(--is-text)]">
                  {portalKind === 'student' ? activeStudent.name : 'Librarian Demo'}
                </p>
                <p className="truncate text-[10px] text-[var(--is-text-muted)]">
                  {portalKind === 'student' ? activeStudent.studentCode : 'Demo Staff'}
                </p>
              </div>
            ) : null}
          </Link>

          <div className="flex flex-col gap-1">
            <Link
              to={portalKind === 'student' ? '/admin/dashboard' : '/student/dashboard'}
              title="Switch portal"
              onClick={() => setDemoRole(portalKind === 'student' ? 'librarian' : 'student')}
              className={cn(
                'flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[var(--is-text-secondary)] hover:bg-[var(--is-surface-muted)]',
                collapsed && 'justify-center px-2',
              )}
            >
              {portalKind === 'student' ? (
                <Shield className="h-4 w-4 shrink-0 text-brand-teal" aria-hidden="true" />
              ) : (
                <UserRound className="h-4 w-4 shrink-0 text-brand-blue" aria-hidden="true" />
              )}
              {!collapsed ? (
                <span>{portalKind === 'student' ? 'Librarian Demo' : 'Student Demo'}</span>
              ) : null}
            </Link>

            <Link
              to="/"
              title="Exit portal to public home"
              onClick={() => setDemoRole('guest')}
              className={cn(
                'flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[var(--is-text-muted)] hover:bg-[var(--is-surface-muted)] hover:text-brand-error',
                collapsed && 'justify-center px-2',
              )}
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!collapsed ? <span>Exit Portal</span> : null}
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[var(--is-border)] bg-[var(--is-surface)]/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open portal navigation"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--is-border)] bg-[var(--is-surface)] text-[var(--is-text)] lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="hidden sm:block">
              <p className="font-display text-sm font-bold text-[var(--is-text)]">{portalTitle}</p>
              <p className="text-[11px] text-[var(--is-text-muted)]">
                Demonstration portal · Local data
              </p>
            </div>
          </div>

          <form onSubmit={handleSearch} className="hidden max-w-md flex-1 md:block">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--is-text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search books, authors, ISBN, or subjects..."
                aria-label="Global portal book search"
                className="h-9 w-full rounded-xl border border-[var(--is-border)] bg-[var(--is-bg)] pr-3 pl-9 text-sm text-[var(--is-text)] placeholder:text-[var(--is-text-muted)] focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-[var(--is-ring)]"
              />
            </div>
          </form>

          <div className="flex items-center gap-2">
            <Link
              to="/student/notifications"
              aria-label={`Notifications (${unreadCount} unread)`}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--is-border)] bg-[var(--is-surface)] text-[var(--is-text-secondary)] hover:bg-[var(--is-surface-muted)]"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadCount > 0 ? (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-blue px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              ) : null}
            </Link>
            <ThemeToggle />
            <Link
              to={portalKind === 'student' ? '/student/settings' : '/admin/settings'}
              className="hidden items-center gap-2 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] px-2.5 py-1.5 text-xs font-semibold text-[var(--is-text)] sm:inline-flex"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-blue text-[11px] font-bold text-white">
                {portalKind === 'student' ? activeStudent.name.slice(0, 1) : 'L'}
              </span>
              <span className="max-w-28 truncate">
                {portalKind === 'student' ? activeStudent.name.split(' ')[0] : 'Librarian'}
              </span>
            </Link>
          </div>
        </header>

        <main id="main-content" className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      {/* Mobile Drawer */}
      {mobileDrawerOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col justify-between bg-[var(--is-surface)] p-4 shadow-xl">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--is-border)] pb-3">
                <BrandMark />
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Close portal navigation"
                  className="rounded-lg p-1.5 text-[var(--is-text-muted)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileDrawerOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium',
                          isActive
                            ? 'bg-brand-blue/10 text-brand-blue dark:text-brand-cyan'
                            : 'text-[var(--is-text-secondary)]',
                        )
                      }
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        <span>{item.label}</span>
                      </span>
                      {item.badgeCount && item.badgeCount > 0 ? (
                        <Badge variant="blue">{item.badgeCount}</Badge>
                      ) : null}
                    </NavLink>
                  )
                })}
              </nav>
            </div>
            <div className="border-t border-[var(--is-border)] pt-3">
              <Link to="/" onClick={() => setMobileDrawerOpen(false)}>
                <Button variant="outline" size="sm" className="w-full">
                  Exit to Public Home
                </Button>
              </Link>
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  )
}
