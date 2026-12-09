# IntelliShelf Roadmap

> **Tagline:** Find Smarter. Navigate Faster. Learn Better.

## Completed Frontend Milestones

- [x] **Workspace & Project Foundation** (`React 19`, `TypeScript`, `Vite`, `Tailwind CSS v4`, `Vitest`, `Playwright`)
- [x] **Branding & Design System** (Navy `#0F172A`, Blue `#2563EB`, Teal `#0D9488`, Cyan `#06B6D4`, Light `#F8FAFC`, Dark `#020617`, `Plus Jakarta Sans`, `Inter`, & `Playfair Display`, Light/Dark/System themes)
- [x] **Public Discovery Pages** (Landing Page `/`, Explore Books `/explore`, Book Details `/books/:bookId`, About `/about`, Custom 404)
- [x] **Flagship 3D Indoor Navigation (`/navigate`)** (Single-floor Three.js architectural cutaway, A* pathfinding, Overview/Walkthrough/Shelf Locator modes, accessible routes, 2D fallback)
- [x] **Library Assistant (`/assistant`)** (Catalog-grounded local demonstration Q&A with navigation shortcuts)
- [x] **Authentication & Onboarding Interfaces** (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/onboarding` with React Hook Form + Zod)
- [x] **Student Portal & Editorial Dashboard** (6-item sidebar with expandable **Dashboard** subpages: `Overview`, `Continue Reading`, `Discover Collections`; Top 10 vibrant ranked carousel; consolidated 5-tab `My Library`; QR Scanner; Settings)
- [x] **Librarian Portal** (8-item consolidated sidebar with contextual sub-navigation tabs across Dashboard, Book Management, Library Layout & 3D Editor, Students, Circulation, QR Management, Analytics + CSV Export, Settings)
- [x] **Verification & Documentation** (Vitest unit & integration tests, 34-route Playwright Chromium verification, desktop/tablet/mobile light/dark screenshots, `docs/*`)

## Pending Backend & Production Integration

- [ ] Provision Supabase PostgreSQL schema and Row-Level Security policies
- [ ] Replace demonstration auth forms with Supabase Auth & server-verified role claims
- [ ] Connect Supabase Realtime subscriptions for live copy availability updates
- [ ] Connect `/assistant` via `AssistantServiceContract` to a server-side Gemini API proxy
- [ ] Configure production Vercel deployment after owner approval
