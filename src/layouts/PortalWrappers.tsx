import {
  BarChart3,
  Bell,
  BookCopy,
  BookOpen,
  Bot,
  CalendarClock,
  Compass,
  Heart,
  History,
  LayoutDashboard,
  Library,
  Map as MapIcon,
  QrCode,
  Repeat,
  Settings,
  Sparkles,
  Users,
  Warehouse,
} from 'lucide-react'
import { PortalLayout, type PortalNavItem } from '@/layouts/PortalLayout'
import { useLibraryStore } from '@/stores/useLibraryStore'

/**
 * Student Portal shell with full 12-item sidebar matching IntelliShelf navigation requirements.
 */
export function StudentPortalShell() {
  const notifications = useLibraryStore((state) => state.notifications)
  const activeStudentId = useLibraryStore((state) => state.activeStudentId)
  const unread = notifications.filter((n) => n.studentId === activeStudentId && !n.read).length

  const items: PortalNavItem[] = [
    { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
    { label: 'Explore Books', to: '/explore', icon: BookOpen },
    { label: '3D Navigation', to: '/navigate', icon: Compass },
    { label: 'Library Assistant', to: '/assistant', icon: Bot },
    { label: 'QR Scanner', to: '/student/scan', icon: QrCode },
    { label: 'My Library', to: '/student/library', icon: Library },
    { label: 'Recommendations', to: '/student/recommendations', icon: Sparkles },
    { label: 'Favorites', to: '/student/favorites', icon: Heart },
    { label: 'Reservations', to: '/student/reservations', icon: CalendarClock },
    { label: 'History', to: '/student/history', icon: History },
    { label: 'Notifications', to: '/student/notifications', icon: Bell, badgeCount: unread },
    { label: 'Settings', to: '/student/settings', icon: Settings },
  ]

  return (
    <PortalLayout
      portalTitle="Student Portal"
      portalKind="student"
      navItems={items}
      defaultCollapsed
    />
  )
}

/**
 * Librarian Portal shell with all 11 administration routes.
 */
export function LibrarianPortalShell() {
  const reservations = useLibraryStore((state) => state.reservations)
  const pendingRes = reservations.filter((r) => r.status === 'pending').length

  const items: PortalNavItem[] = [
    { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Manage Books', to: '/admin/books', icon: BookOpen },
    { label: 'Physical Copies', to: '/admin/copies', icon: BookCopy },
    { label: 'Students', to: '/admin/students', icon: Users },
    { label: 'Racks & Shelves', to: '/admin/locations', icon: Warehouse },
    { label: '3D Layout Editor', to: '/admin/layout', icon: MapIcon },
    { label: 'QR Generator', to: '/admin/qr', icon: QrCode },
    { label: 'Borrow & Return', to: '/admin/transactions', icon: Repeat },
    {
      label: 'Reservations',
      to: '/admin/reservations',
      icon: CalendarClock,
      badgeCount: pendingRes,
    },
    { label: 'Analytics', to: '/admin/analytics', icon: BarChart3 },
    { label: 'Settings', to: '/admin/settings', icon: Settings },
  ]

  return <PortalLayout portalTitle="Librarian Portal" portalKind="librarian" navItems={items} />
}
