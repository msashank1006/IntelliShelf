import {
  useEffect,
  useRef,
  useState,
  type ElementType,
  type FormEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react'
import {
  Bell,
  BookOpen,
  Bot,
  CheckCheck,
  ChevronDown,
  Compass,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  QrCode,
  Search,
  Settings,
  Shield,
  UserRound,
  X,
} from 'lucide-react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Badge, BrandMark, Button, PageTransition, ThemeToggle } from '@/components/ui'
import { isSupabaseConfigured } from '@/config/env'
import { useAuthStore } from '@/stores/useAuthStore'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { cn } from '@/utils/cn'

export interface PortalChildNavItem {
  label: string
  to: string
  end?: boolean
}

export interface PortalNavItem {
  label: string
  to: string
  icon: ElementType
  badgeCount?: number
  children?: PortalChildNavItem[]
}

export interface PortalLayoutProps {
  portalTitle: string
  portalKind: 'student' | 'librarian'
  navItems: PortalNavItem[]
  bottomNavItem?: PortalNavItem
  defaultCollapsed?: boolean
}

/**
 * Shared responsive shell for Student and Librarian portals with compact expandable sidebar,
 * notification dropdown, profile menu, and mobile bottom navigation.
 */
export function PortalLayout({
  portalTitle,
  portalKind,
  navItems,
  bottomNavItem,
  defaultCollapsed = false,
}: PortalLayoutProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(defaultCollapsed)
  const [expandedParents, setExpandedParents] = useState<Record<string, boolean>>({
    '/student/dashboard': true,
  })
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [moreSheetOpen, setMoreSheetOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const notifRef = useRef<HTMLDivElement | null>(null)
  const profileRef = useRef<HTMLDivElement | null>(null)

  const students = useLibraryStore((state) => state.students)
  const activeStudentId = useLibraryStore((state) => state.activeStudentId)
  const notifications = useLibraryStore((state) => state.notifications)
  const markNotificationRead = useLibraryStore((state) => state.markNotificationRead)
  const markAllNotificationsRead = useLibraryStore((state) => state.markAllNotificationsRead)
  const setDemoRole = useLibraryStore((state) => state.setDemoRole)
  const clearUserSessionData = useLibraryStore((state) => state.clearUserSessionData)
  const backendSyncStatus = useLibraryStore((state) => state.backendSyncStatus)
  const authProfile = useAuthStore((state) => state.profile)
  const authStudentProfile = useAuthStore((state) => state.studentProfile)
  const authLibrarianProfile = useAuthStore((state) => state.librarianProfile)
  const signOutAuth = useAuthStore((state) => state.signOut)
  const supabaseReady = isSupabaseConfigured()

  const activeStudent = students.find((s) => s.id === activeStudentId) ?? students[0]
  const displayName =
    supabaseReady && authProfile
      ? authProfile.full_name
      : portalKind === 'student'
        ? (activeStudent?.name ?? 'Student Member')
        : 'Librarian Staff'
  const displayCode =
    supabaseReady && portalKind === 'librarian' && authLibrarianProfile
      ? `${authLibrarianProfile.staff_code} · ${authLibrarianProfile.title}`
      : supabaseReady && authStudentProfile
        ? authStudentProfile.student_code
        : portalKind === 'student'
          ? (activeStudent?.studentCode ?? 'Student')
          : 'Staff Portal'
  const notificationsRoute =
    portalKind === 'librarian' ? '/admin/notifications' : '/student/notifications'
  const myNotifications = notifications.filter((n) => n.studentId === activeStudentId)
  const unreadCount = myNotifications.filter((n) => !n.read).length

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false)
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false)
      }
    }
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setNotificationsOpen(false)
        setProfileMenuOpen(false)
        setMoreSheetOpen(false)
        setMobileDrawerOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  const handleSearch = (event: FormEvent) => {
    event.preventDefault()
    navigate(
      searchQuery.trim() ? `/explore?q=${encodeURIComponent(searchQuery.trim())}` : '/explore',
    )
  }

  const handleLogout = async (event: ReactMouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    setProfileMenuOpen(false)
    clearUserSessionData()
    navigate('/', { replace: true })
    await signOutAuth()
  }

  const settingsRoute = portalKind === 'student' ? '/student/settings' : '/admin/settings'

  return (
    <div className="flex min-h-screen overflow-x-clip bg-[var(--is-bg)] text-[var(--is-text)]">
      {/* Desktop Floating Vertically Centered Sidebar (Forest Green #0B3528 + Antique Gold) */}
      <aside
        aria-label={`${portalTitle} navigation`}
        className={cn(
          'relative hidden shrink-0 flex-col justify-between overflow-hidden border border-[#1E4F3D] bg-[#0B3528] text-[#F5EDDF] shadow-[0_22px_48px_-14px_rgba(4,14,10,0.52)] transition-[width] duration-300 ease-out lg:sticky lg:top-3 lg:my-3 lg:ml-3 lg:flex lg:h-[calc(100vh-1.5rem)] lg:rounded-3xl',
          collapsed ? 'w-[74px]' : 'w-60',
        )}
      >
        {/* Subtle Architectural Arch Illustration anchored inside expanded sidebar bottom */}
        {!collapsed ? (
          <img
            src="/images/sidebar-arch-crest.jpg"
            alt=""
            aria-hidden="true"
            loading="lazy"
            className="pointer-events-none absolute right-0 bottom-0 left-0 h-56 w-full object-cover opacity-[0.14] mix-blend-lighten select-none"
          />
        ) : null}

        <div className="relative z-10 flex min-h-0 flex-1 flex-col">
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#1E4F3D] px-3.5">
            <Link to="/" className="overflow-hidden" aria-label="IntelliShelf Home">
              <BrandMark variant={collapsed ? 'compact' : 'full'} tone="dark" />
            </Link>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="cursor-pointer rounded-lg p-1.5 text-[#B5C4B7] hover:bg-white/10 hover:text-[#F5EDDF]"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <nav
            aria-label="Primary sidebar links"
            className="my-auto space-y-1.5 overflow-y-auto p-2.5"
          >
            {navItems.map((item) => {
              const Icon = item.icon
              const hasChildren = Boolean(item.children && item.children.length > 0)
              const childActive = hasChildren
                ? item.children!.some((child) =>
                    child.end
                      ? location.pathname === child.to
                      : location.pathname.startsWith(child.to),
                  )
                : false
              const isExpanded = expandedParents[item.to] ?? childActive

              return (
                <div key={item.to} className="space-y-1">
                  <div className="group/item relative flex items-center">
                    <NavLink
                      to={item.to}
                      end={hasChildren}
                      title={collapsed ? item.label : undefined}
                      aria-label={item.label}
                      className={({ isActive }) => {
                        const active = isActive || childActive
                        return cn(
                          'group relative flex flex-1 items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                          active
                            ? 'bg-[#D4A64F]/18 text-[#E1B86A]'
                            : 'text-[#D4DFD5] hover:bg-white/10 hover:text-[#F5EDDF]',
                          collapsed && 'justify-center px-2',
                          hasChildren && !collapsed && 'pr-9',
                        )
                      }}
                    >
                      {({ isActive }) => {
                        const active = isActive || childActive
                        return (
                          <>
                            {active ? (
                              <span
                                aria-hidden="true"
                                className="absolute top-2 bottom-2 left-0 w-1 rounded-r-full bg-[#D4A64F]"
                              />
                            ) : null}
                            <span className="flex items-center gap-3">
                              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                              {!collapsed ? <span>{item.label}</span> : null}
                            </span>
                            {!collapsed && item.badgeCount && item.badgeCount > 0 ? (
                              <Badge variant="blue">{item.badgeCount}</Badge>
                            ) : null}
                          </>
                        )
                      }}
                    </NavLink>

                    {hasChildren && !collapsed ? (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedParents((prev) => ({ ...prev, [item.to]: !isExpanded }))
                        }
                        aria-expanded={isExpanded}
                        aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${item.label} sub-navigation`}
                        className="absolute right-2 cursor-pointer rounded-md p-1 text-[#B5C4B7] hover:bg-white/10 hover:text-[#F5EDDF]"
                      >
                        <ChevronDown
                          className={cn(
                            'h-3.5 w-3.5 transition-transform duration-150',
                            isExpanded && 'rotate-180',
                          )}
                          aria-hidden="true"
                        />
                      </button>
                    ) : null}
                  </div>

                  {hasChildren && !collapsed && isExpanded ? (
                    <div
                      role="region"
                      aria-label={`${item.label} sub-navigation`}
                      className="ml-4 space-y-0.5 border-l border-[#1E4F3D] pl-3"
                    >
                      {item.children!.map((child) => (
                        <NavLink
                          key={child.to}
                          to={child.to}
                          end={child.end}
                          className={({ isActive }) =>
                            cn(
                              'block rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors',
                              isActive
                                ? 'bg-[#D4A64F]/18 font-semibold text-[#E1B86A]'
                                : 'text-[#B5C4B7] hover:bg-white/10 hover:text-[#F5EDDF]',
                            )
                          }
                        >
                          {child.label}
                        </NavLink>
                      ))}
                    </div>
                  ) : null}
                </div>
              )
            })}
          </nav>
        </div>

        {/* Bottom Sidebar: Settings, Profile Avatar & Logout */}
        <div className="relative z-10 space-y-1.5 border-t border-[#1E4F3D] p-2.5">
          {bottomNavItem ? (
            <NavLink
              to={bottomNavItem.to}
              title={collapsed ? bottomNavItem.label : undefined}
              aria-label={bottomNavItem.label}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-[#D4A64F]/18 text-[#E1B86A]'
                    : 'text-[#D4DFD5] hover:bg-white/10 hover:text-[#F5EDDF]',
                  collapsed && 'justify-center px-2',
                )
              }
            >
              <bottomNavItem.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!collapsed ? <span>{bottomNavItem.label}</span> : null}
            </NavLink>
          ) : null}

          <Link
            to={settingsRoute}
            title={
              portalKind === 'student'
                ? `${activeStudent?.name ?? displayName} · Profile`
                : 'Librarian Profile'
            }
            className={cn(
              'flex items-center gap-2.5 rounded-xl bg-white/10 p-2 backdrop-blur-xs transition-colors hover:bg-white/16',
              collapsed && 'justify-center',
            )}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#D4A64F] text-xs font-bold text-[#0B3528]">
              {authProfile?.avatar_url ? (
                <img
                  src={authProfile.avatar_url}
                  alt={displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                displayName.slice(0, 1)
              )}
            </span>
            {!collapsed ? (
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#F5EDDF]">{displayName}</p>
                <p className="truncate text-[10px] text-[#B5C4B7]">{displayCode}</p>
              </div>
            ) : null}
          </Link>

          <Link
            to="/"
            title="Logout to public home"
            aria-label="Logout"
            onClick={(e) => void handleLogout(e)}
            className={cn(
              'flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#B5C4B7] hover:bg-white/10 hover:text-rose-300',
              collapsed && 'justify-center px-2',
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed ? <span>Logout</span> : null}
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#1E4F3D] bg-[#0B3528] px-4 text-[#F5EDDF] shadow-sm sm:px-6">
          <div className="flex items-center gap-2.5">
            {portalKind === 'librarian' ? (
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                aria-label="Open portal navigation"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#285A48] bg-white/10 text-[#F5EDDF] lg:hidden"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <Link to="/student/dashboard" className="lg:hidden" aria-label="IntelliShelf Home">
                <BrandMark variant="compact" />
              </Link>
            )}
            <div className="hidden sm:block">
              <p className="font-display text-sm font-bold text-[#F5EDDF]">{portalTitle}</p>
              <p className="text-[11px] text-[#B5C4B7]">
                {supabaseReady
                  ? backendSyncStatus === 'syncing'
                    ? 'Supabase PostgreSQL · Syncing...'
                    : backendSyncStatus === 'error'
                      ? 'Supabase PostgreSQL · Sync error'
                      : 'Supabase PostgreSQL · Live Realtime'
                  : 'Demonstration portal · Local data'}
              </p>
            </div>
          </div>

          <form onSubmit={handleSearch} className="hidden max-w-md flex-1 md:block">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#B5C4B7]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search books, authors, ISBN, or subjects..."
                aria-label="Global portal book search"
                className="h-9 w-full rounded-xl border border-[#285A48] bg-white/10 pr-3 pl-9 text-sm text-[#F5EDDF] placeholder:text-[#B5C4B7] focus:border-[#D4A64F] focus:bg-white/15 focus:outline-none focus:ring-2 focus:ring-[#D4A64F]/40"
              />
            </div>
          </form>

          <div className="flex items-center gap-2">
            {/* Quick Mobile Shortcuts for AI Assistant & QR Scanner */}
            {portalKind === 'student' ? (
              <div className="flex items-center gap-1.5 lg:hidden">
                <Link
                  to="/student/scan"
                  aria-label="QR Scanner"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#285A48] bg-white/10 text-[#E1B86A]"
                >
                  <QrCode className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/assistant"
                  aria-label="AI Assistant"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#285A48] bg-white/10 text-[#F5EDDF]"
                >
                  <Bot className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            ) : null}

            {/* Notification Bell + Dropdown Panel */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen((o) => !o)
                  setProfileMenuOpen(false)
                }}
                aria-expanded={notificationsOpen}
                aria-label={`Notifications (${unreadCount} unread)`}
                className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#285A48] bg-white/10 text-[#F5EDDF] hover:bg-white/15"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadCount > 0 ? (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D4A64F] px-1 text-[10px] font-bold text-[#0B3528]">
                    {unreadCount}
                  </span>
                ) : null}
              </button>

              {notificationsOpen ? (
                <div
                  role="dialog"
                  aria-label="Notifications dropdown"
                  className="absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-[var(--is-border)] bg-[var(--is-surface)] p-3.5 shadow-[var(--is-shadow-md)]"
                >
                  <div className="mb-2.5 flex items-center justify-between border-b border-[var(--is-border)] pb-2">
                    <span className="font-display text-sm font-bold text-[var(--is-text)]">
                      Notifications ({unreadCount})
                    </span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      disabled={unreadCount === 0}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-brand-blue disabled:opacity-40 dark:text-brand-cyan"
                    >
                      <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Mark all read</span>
                    </button>
                  </div>

                  <div className="max-h-64 space-y-2 overflow-y-auto">
                    {myNotifications.slice(0, 4).map((item) => (
                      <div
                        key={item.id}
                        className={cn(
                          'rounded-xl border p-2.5 text-xs',
                          item.read
                            ? 'border-[var(--is-border)] bg-[var(--is-surface)]'
                            : 'border-brand-blue/30 bg-brand-blue/5',
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold text-[var(--is-text)]">{item.title}</p>
                          {!item.read ? (
                            <button
                              type="button"
                              onClick={() => markNotificationRead(item.id)}
                              className="cursor-pointer text-[10px] font-semibold text-brand-blue dark:text-brand-cyan"
                            >
                              Read
                            </button>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-[var(--is-text-muted)]">{item.message}</p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-2.5 border-t border-[var(--is-border)] pt-2 text-center">
                    <Link
                      to={notificationsRoute}
                      onClick={() => setNotificationsOpen(false)}
                      className="text-xs font-semibold text-brand-blue hover:underline dark:text-brand-cyan"
                    >
                      View all notifications →
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>

            <ThemeToggle tone="emerald" />

            {/* Profile Dropdown Menu */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((o) => !o)
                  setNotificationsOpen(false)
                }}
                aria-expanded={profileMenuOpen}
                aria-label="Profile menu"
                className="hidden cursor-pointer items-center gap-2 rounded-xl border border-[#285A48] bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-[#F5EDDF] hover:bg-white/15 sm:inline-flex"
              >
                <span className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-full bg-[#D4A64F] text-[11px] font-bold text-[#0B3528]">
                  {authProfile?.avatar_url ? (
                    <img
                      src={authProfile.avatar_url}
                      alt={displayName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    displayName.slice(0, 1)
                  )}
                </span>
                <span className="max-w-24 truncate">{displayName.split(' ')[0]}</span>
              </button>

              {profileMenuOpen ? (
                <div
                  role="menu"
                  aria-label="Account menu"
                  className="absolute right-0 z-50 mt-2 w-56 rounded-2xl border border-[var(--is-border)] bg-[var(--is-surface)] p-2 shadow-[var(--is-shadow-md)]"
                >
                  <div className="border-b border-[var(--is-border)] px-3 py-2">
                    <p className="truncate text-xs font-bold text-[var(--is-text)]">
                      {displayName}
                    </p>
                    <p className="truncate text-[11px] text-[var(--is-text-muted)]">
                      {portalKind === 'student'
                        ? (authStudentProfile?.department ??
                          activeStudent?.department ??
                          'Student Portal')
                        : (authLibrarianProfile?.desk_location ?? 'Main Circulation Desk')}
                    </p>
                  </div>
                  <div className="space-y-1 pt-1.5">
                    <Link
                      to={settingsRoute}
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[var(--is-text-secondary)] hover:bg-[var(--is-surface-muted)]"
                    >
                      <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Profile & Settings</span>
                    </Link>
                    {!supabaseReady ? (
                      <Link
                        to={portalKind === 'student' ? '/admin/dashboard' : '/student/dashboard'}
                        onClick={() => {
                          setDemoRole(portalKind === 'student' ? 'librarian' : 'student')
                          setProfileMenuOpen(false)
                        }}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[var(--is-text-secondary)] hover:bg-[var(--is-surface-muted)]"
                      >
                        {portalKind === 'student' ? (
                          <Shield className="h-3.5 w-3.5 text-brand-teal" aria-hidden="true" />
                        ) : (
                          <UserRound
                            className="h-3.5 w-3.5 text-brand-blue dark:text-[#E1B86A]"
                            aria-hidden="true"
                          />
                        )}
                        <span>
                          {portalKind === 'student'
                            ? 'Switch to Librarian Demo'
                            : 'Switch to Student Demo'}
                        </span>
                      </Link>
                    ) : null}
                    <Link
                      to="/"
                      onClick={(e) => void handleLogout(e)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-brand-error hover:bg-[var(--is-surface-muted)]"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Logout</span>
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main
          id="main-content"
          className={cn(
            'min-w-0 flex-1 p-4 sm:p-6 lg:p-8',
            portalKind === 'student' && 'pb-24 lg:pb-8',
          )}
        >
          <PageTransition routeKey={location.pathname}>
            <Outlet />
          </PageTransition>
        </main>
      </div>

      {/* Student Mobile Compact Bottom Navigation */}
      {portalKind === 'student' ? (
        <nav
          aria-label="Mobile bottom navigation"
          className="fixed right-0 bottom-0 left-0 z-40 grid h-16 grid-cols-5 border-t border-[var(--is-border)] bg-[var(--is-surface)]/95 backdrop-blur-md lg:hidden"
        >
          {[
            { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
            { label: 'Explore', to: '/explore', icon: BookOpen },
            { label: 'Navigate', to: '/navigate', icon: Compass },
            { label: 'My Library', to: '/student/library', icon: Library },
          ].map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center justify-center gap-1 text-[10px] font-medium',
                    isActive
                      ? 'text-brand-blue dark:text-brand-cyan'
                      : 'text-[var(--is-text-muted)]',
                  )
                }
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
          <button
            type="button"
            onClick={() => setMoreSheetOpen((o) => !o)}
            aria-expanded={moreSheetOpen}
            className={cn(
              'flex cursor-pointer flex-col items-center justify-center gap-1 text-[10px] font-medium',
              moreSheetOpen
                ? 'text-brand-blue dark:text-brand-cyan'
                : 'text-[var(--is-text-muted)]',
            )}
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>More</span>
          </button>
        </nav>
      ) : null}

      {/* Mobile "More" Bottom Sheet for Student Portal */}
      {moreSheetOpen ? (
        <div className="fixed inset-0 z-50 flex items-end lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMoreSheetOpen(false)}
          />
          <div className="relative z-10 w-full rounded-t-3xl border-t border-[var(--is-border)] bg-[var(--is-surface)] p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-display text-base font-bold text-[var(--is-text)]">
                Quick Tools & Account
              </span>
              <button
                type="button"
                onClick={() => setMoreSheetOpen(false)}
                aria-label="Close more menu"
                className="rounded-lg p-1.5 text-[var(--is-text-muted)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                to="/assistant"
                onClick={() => setMoreSheetOpen(false)}
                className="flex items-center gap-2.5 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-3 text-xs font-semibold text-[var(--is-text)]"
              >
                <Bot className="h-4 w-4 text-brand-blue dark:text-brand-cyan" aria-hidden="true" />
                <span>AI Assistant</span>
              </Link>
              <Link
                to="/student/scan"
                onClick={() => setMoreSheetOpen(false)}
                className="flex items-center gap-2.5 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-3 text-xs font-semibold text-[var(--is-text)]"
              >
                <QrCode className="h-4 w-4 text-brand-teal" aria-hidden="true" />
                <span>QR Scanner</span>
              </Link>
              <Link
                to="/student/dashboard/reading"
                onClick={() => setMoreSheetOpen(false)}
                className="flex items-center gap-2.5 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-3 text-xs font-semibold text-[var(--is-text)]"
              >
                <BookOpen
                  className="h-4 w-4 text-brand-blue dark:text-[#E1B86A]"
                  aria-hidden="true"
                />
                <span>Continue Reading</span>
              </Link>
              <Link
                to="/student/dashboard/collections"
                onClick={() => setMoreSheetOpen(false)}
                className="flex items-center gap-2.5 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-3 text-xs font-semibold text-[var(--is-text)]"
              >
                <Compass className="h-4 w-4 text-brand-teal" aria-hidden="true" />
                <span>Discover Collections</span>
              </Link>
              <Link
                to="/student/recommendations"
                onClick={() => setMoreSheetOpen(false)}
                className="flex items-center gap-2.5 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-3 text-xs font-semibold text-[var(--is-text)]"
              >
                <BookOpen
                  className="h-4 w-4 text-brand-blue dark:text-[#E1B86A]"
                  aria-hidden="true"
                />
                <span>Recommendations</span>
              </Link>
              <Link
                to="/student/settings"
                onClick={() => setMoreSheetOpen(false)}
                className="flex items-center gap-2.5 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-3 text-xs font-semibold text-[var(--is-text)]"
              >
                <Settings className="h-4 w-4 text-[var(--is-text-secondary)]" aria-hidden="true" />
                <span>Profile & Settings</span>
              </Link>
            </div>
            <div className="mt-3 flex gap-2 border-t border-[var(--is-border)] pt-3">
              <Link
                to="/admin/dashboard"
                onClick={() => {
                  setDemoRole('librarian')
                  setMoreSheetOpen(false)
                }}
                className="flex-1"
              >
                <Button variant="outline" size="sm" className="w-full">
                  Librarian Demo
                </Button>
              </Link>
              <Link
                to="/"
                onClick={() => {
                  setDemoRole('guest')
                  setMoreSheetOpen(false)
                }}
                className="flex-1"
              >
                <Button variant="ghost" size="sm" className="w-full">
                  Exit Portal
                </Button>
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      {/* Mobile Drawer (Librarian Portal) */}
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
