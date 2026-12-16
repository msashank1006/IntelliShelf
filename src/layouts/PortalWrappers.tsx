import {
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Clock,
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
 * Streamlined 5-item Student Portal sidebar (QR scanning integrated into Explore Books;
 * Notifications in top header; Settings & Profile anchored at sidebar bottom).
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
 * Dedicated 10-item Library Staff Portal sidebar covering all operational workflows.
 */
export function LibrarianPortalShell() {
  const reservations = useLibraryStore((state) => state.reservations)
  const renewalRequests = useLibraryStore((state) => state.renewalRequests)
  const transactions = useLibraryStore((state) => state.transactions)
  const notifications = useLibraryStore((state) => state.notifications)
  const activeStudentId = useLibraryStore((state) => state.activeStudentId)

  const pendingRes = reservations.filter((r) => r.status === 'pending').length
  const overdueOrRenewals =
    renewalRequests.filter((r) => r.status === 'pending').length +
    transactions.filter((t) => t.status === 'overdue').length
  const unreadAlerts = notifications.filter(
    (n) => n.studentId === activeStudentId && !n.read,
  ).length

  const items: PortalNavItem[] = [
    { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Students', to: '/admin/students', icon: Users },
    { label: 'Book Management', to: '/admin/books', icon: BookOpen },
    {
      label: 'Issue & Return',
      to: '/admin/transactions',
      icon: Repeat,
      badgeCount: pendingRes,
    },
    {
      label: 'Overdue & Renewals',
      to: '/admin/renewals',
      icon: Clock,
      badgeCount: overdueOrRenewals,
    },
    { label: 'QR Management', to: '/admin/qr', icon: QrCode },
    {
      label: 'Notifications',
      to: '/admin/notifications',
      icon: Bell,
      badgeCount: unreadAlerts,
    },
    { label: 'Library Layout', to: '/admin/layout', icon: MapIcon },
    { label: 'Analytics', to: '/admin/analytics', icon: BarChart3 },
    { label: 'Settings', to: '/admin/settings', icon: Settings },
  ]

  return <PortalLayout portalTitle="Library Staff Portal" portalKind="librarian" navItems={items} />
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
