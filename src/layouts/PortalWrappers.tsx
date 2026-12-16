import {
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Compass,
  LayoutDashboard,
  Library,
  Map as MapIcon,
  QrCode,
  Repeat,
  Settings,
  Users,
} from 'lucide-react'
import { MainLayout } from '@/components/layout/MainLayout'
import { env, isSupabaseConfigured } from '@/config/env'
import { PortalLayout, type PortalNavItem } from '@/layouts/PortalLayout'
import { useAuthStore } from '@/stores/useAuthStore'
import { useLibraryStore } from '@/stores/useLibraryStore'

/**
 * Simplified 6-item Student Portal sidebar with Settings & Profile anchored at the bottom.
 */
export function StudentPortalShell() {
  const items: PortalNavItem[] = [
    {
      label: 'Dashboard',
      to: '/student/dashboard',
      icon: LayoutDashboard,
      children: [
        { label: 'Overview', to: '/student/dashboard', end: true },
        { label: 'Continue Reading', to: '/student/dashboard/reading' },
        { label: 'Discover Collections', to: '/student/dashboard/collections' },
      ],
    },
    { label: 'Explore Books', to: '/explore', icon: BookOpen },
    { label: '3D Navigation', to: '/navigate', icon: Compass },
    { label: 'AI Assistant', to: '/assistant', icon: Bot },
    { label: 'QR Scanner', to: '/student/scan', icon: QrCode },
    { label: 'My Library', to: '/student/library', icon: Library },
  ]

  const settingsItem: PortalNavItem = {
    label: 'Settings',
    to: '/student/settings',
    icon: Settings,
  }

  return (
    <PortalLayout
      portalTitle="Student Portal"
      portalKind="student"
      navItems={items}
      bottomNavItem={settingsItem}
      defaultCollapsed={false}
    />
  )
}

/**
 * Consolidated 8-item Librarian Portal sidebar with contextual sub-navigation tabs on paired views.
 */
export function LibrarianPortalShell() {
  const reservations = useLibraryStore((state) => state.reservations)
  const renewalRequests = useLibraryStore((state) => state.renewalRequests)
  const notifications = useLibraryStore((state) => state.notifications)
  const activeStudentId = useLibraryStore((state) => state.activeStudentId)

  const pendingCirculation =
    reservations.filter((r) => r.status === 'pending').length +
    renewalRequests.filter((r) => r.status === 'pending').length
  const unreadAlerts = notifications.filter(
    (n) => n.studentId === activeStudentId && !n.read,
  ).length

  const items: PortalNavItem[] = [
    { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Book Management', to: '/admin/books', icon: BookOpen },
    { label: 'Library Layout', to: '/admin/layout', icon: MapIcon },
    { label: 'Students', to: '/admin/students', icon: Users },
    {
      label: 'Circulation',
      to: '/admin/transactions',
      icon: Repeat,
      badgeCount: pendingCirculation,
    },
    { label: 'QR Management', to: '/admin/qr', icon: QrCode },
    { label: 'Analytics', to: '/admin/analytics', icon: BarChart3 },
    {
      label: 'Notifications',
      to: '/admin/notifications',
      icon: Bell,
      badgeCount: unreadAlerts,
    },
  ]

  const settingsItem: PortalNavItem = {
    label: 'Settings',
    to: '/admin/settings',
    icon: Settings,
  }

  return (
    <PortalLayout
      portalTitle="Librarian Portal"
      portalKind="librarian"
      navItems={items}
      bottomNavItem={settingsItem}
    />
  )
}

/**
 * Keeps the role-appropriate sidebar & header visible on shared routes (/explore, /books/:id,
 * /navigate, /assistant, /about) when authenticated, while rendering clean public navigation for guests.
 */
export function AdaptivePortalLayout() {
  const supabaseReady = isSupabaseConfigured()
  const session = useAuthStore((s) => s.session)
  const user = useAuthStore((s) => s.user)
  const role = useAuthStore((s) => s.role)
  const demoRole = useLibraryStore((s) => s.demoRole)

  if (supabaseReady && session && user) {
    return role === 'librarian' ? <LibrarianPortalShell /> : <StudentPortalShell />
  }

  if (!supabaseReady && env.enableLocalDemoMode && demoRole !== 'guest') {
    return demoRole === 'librarian' ? <LibrarianPortalShell /> : <StudentPortalShell />
  }

  return <MainLayout />
}
