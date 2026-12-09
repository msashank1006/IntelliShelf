export interface NavItem {
  label: string
  to: string
  badge?: string
}

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { label: 'Home', to: '/' },
  { label: 'Explore Books', to: '/explore' },
  { label: '3D Navigation', to: '/navigate' },
  { label: 'Library Assistant', to: '/assistant' },
  { label: 'About', to: '/about' },
]

export const FOOTER_PUBLIC_ITEMS: NavItem[] = [
  { label: 'Home', to: '/' },
  { label: 'Explore Books', to: '/explore' },
  { label: '3D Navigation', to: '/navigate' },
  { label: 'Library Assistant', to: '/assistant' },
  { label: 'About IntelliShelf', to: '/about' },
]

export const FOOTER_PORTAL_ITEMS: NavItem[] = [
  { label: 'Student Dashboard (Demo)', to: '/student/dashboard' },
  { label: 'QR Scanner', to: '/student/scan' },
  { label: 'Librarian Portal (Demo)', to: '/admin/dashboard' },
  { label: '3D Layout Editor', to: '/admin/layout' },
]
