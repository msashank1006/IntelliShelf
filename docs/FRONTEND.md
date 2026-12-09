# Frontend Structure & Conventions

## Brand Tokens (`src/styles/tokens.css`)

- Primary Navy: `#0F172A`
- Primary Blue: `#2563EB`
- Secondary Teal: `#0D9488`
- Accent Cyan: `#06B6D4`
- Light Canvas: `#F8FAFC`
- Dark Canvas: `#020617`
- Semantic Status: Success `#16A34A`, Warning `#F59E0B`, Error `#DC2626`

## Typography

- Headings: `Plus Jakarta Sans` (`font-display`)
- Body & Metadata: `Inter` (`font-sans`)

## Route Inventory (32 Primary Routes)

- **Public (7):** `/`, `/explore`, `/books/:bookId`, `/navigate`, `/assistant`, `/about`, `*` (404)
- **Auth & Onboarding (5):** `/login`, `/register`, `/forgot-password`, `/reset-password`, `/onboarding`
- **Student Portal (9):** `/student/dashboard`, `/student/library`, `/student/scan`, `/student/recommendations`, `/student/favorites`, `/student/reservations`, `/student/history`, `/student/notifications`, `/student/settings`
- **Librarian Portal (11):** `/admin/dashboard`, `/admin/books`, `/admin/copies`, `/admin/students`, `/admin/locations`, `/admin/layout`, `/admin/qr`, `/admin/transactions`, `/admin/reservations`, `/admin/analytics`, `/admin/settings`
