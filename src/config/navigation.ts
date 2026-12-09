export interface NavItem {
  label: string
  to: string
  badge?: string
}

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { label: 'Foundation', to: '/' },
  { label: 'Discovery', to: '/discovery', badge: 'Phase 2' },
  { label: '3D Map', to: '/navigation-3d', badge: 'Phase 3' },
  { label: 'QR Scan', to: '/qr', badge: 'Phase 3' },
  { label: 'Assistant', to: '/assistant', badge: 'Phase 4' },
  { label: 'Librarian', to: '/librarian', badge: 'Phase 5' },
]

export const FOOTER_NAV_ITEMS: NavItem[] = [
  { label: 'Foundation', to: '/' },
  { label: 'Discovery', to: '/discovery' },
  { label: '3D Navigation', to: '/navigation-3d' },
  { label: 'AI Assistant', to: '/assistant' },
]
