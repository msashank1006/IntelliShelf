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
  { label: 'Student Login', to: '/login' },
  { label: 'Student Registration', to: '/signup' },
  { label: '3D Library Navigation', to: '/navigate' },
  { label: 'Library Staff Portal', to: '/admin/login' },
]
