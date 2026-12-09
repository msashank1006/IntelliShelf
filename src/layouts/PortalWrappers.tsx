import {
  BarChart3,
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
import { PortalLayout, type PortalNavItem } from '@/layouts/PortalLayout'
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
      defaultCollapsed
    />
  )
}

/**
 * Consolidated 8-item Librarian Portal sidebar with contextual sub-navigation tabs on paired views.
 */
export function LibrarianPortalShell() {
  const reservations = useLibraryStore((state) => state.reservations)
  const pendingRes = reservations.filter((r) => r.status === 'pending').length

  const items: PortalNavItem[] = [
    { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Book Management', to: '/admin/books', icon: BookOpen },
    { label: 'Library Layout', to: '/admin/layout', icon: MapIcon },
    { label: 'Students', to: '/admin/students', icon: Users },
    { label: 'Circulation', to: '/admin/transactions', icon: Repeat, badgeCount: pendingRes },
    { label: 'QR Management', to: '/admin/qr', icon: QrCode },
    { label: 'Analytics', to: '/admin/analytics', icon: BarChart3 },
    { label: 'Settings', to: '/admin/settings', icon: Settings },
  ]

  return <PortalLayout portalTitle="Librarian Portal" portalKind="librarian" navItems={items} />
}
