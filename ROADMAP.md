# IntelliShelf Roadmap

> **Tagline:** Find Smarter. Navigate Faster. Learn Better.

## Completed Frontend Milestones

- [x] **Workspace & Project Foundation** (`React 19`, `TypeScript`, `Vite`, `Tailwind CSS v4`, `Vitest`, `Playwright`)
- [x] **Branding & Design System** (Navy `#0F172A`, Blue `#2563EB`, Teal `#0D9488`, Cyan `#06B6D4`, Light `#F8FAFC`, Dark `#020617`, `Plus Jakarta Sans` + `Inter`, Light/Dark/System themes)
- [x] **Public Discovery Pages** (Landing Page `/`, Explore Books `/explore`, Book Details `/books/:bookId`, About `/about`, Custom 404)
- [x] **Flagship 3D Indoor Navigation (`/navigate`)** (3-floor Three.js scene, A* pathfinding, Overview/Walkthrough/Shelf Locator modes, accessible elevator routes, 2D fallback)
- [x] **Library Assistant (`/assistant`)** (Catalog-grounded local demonstration Q&A with navigation shortcuts)
- [x] **Authentication & Onboarding Interfaces** (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/onboarding` with React Hook Form + Zod)
- [x] **Student Portal (9 Pages)** (Dashboard with Top 10 carousel, My Library, QR Scanner, Recommendations, Favorites, Reservations, Borrowing History, Notifications, Settings)
- [x] **Librarian Portal (11 Pages)** (Dashboard, Manage Books, Physical Copies, Students, Racks & Shelves, 3D Layout Editor, QR Generator, Borrowing & Returns, Reservations, Analytics + CSV Export, Settings)
- [x] **Verification & Documentation** (Vitest unit & integration tests, 32-route Playwright Chromium verification, desktop/tablet/mobile screenshots, `docs/*`)

## Pending Backend & Production Integration

- [ ] Provision Supabase PostgreSQL schema and Row-Level Security policies
- [ ] Replace demonstration auth forms with Supabase Auth & server-verified role claims
- [ ] Connect Supabase Realtime subscriptions for live copy availability updates
- [ ] Connect `/assistant` via `AssistantServiceContract` to a server-side Gemini API proxy
- [ ] Configure production Vercel deployment after owner approval
