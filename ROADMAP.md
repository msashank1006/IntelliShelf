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

## Phase 2 — Supabase Production Backend Implementation

- [x] Normalized PostgreSQL schema & migrations (`supabase/migrations/202612090001_initial_schema.sql`)
- [x] Row Level Security across all tables, `is_librarian()` enforcement, `search_path` hardening & atomic lending/reservation RPCs (`202612090002`)
- [x] Storage buckets (`book-covers`, `library-assets`, `avatars`) & Realtime publication (`202612090003`, `202612090004`)
- [x] Deterministic development seed SQL (`supabase/seed.sql` — 102 titles, 238 physical copies, QR registry, single-floor 3D layout)
- [x] Supabase Auth integration (`useAuthStore`, `ProtectedRoute`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/onboarding`)
- [x] Typed Supabase catalog, circulation, layout, personal library, admin analytics, Realtime sync & Edge Functions (`ai-assistant`, `admin-provision-librarian`)
- [x] Backend documentation (`docs/BACKEND.md`, `DATABASE.md`, `SECURITY.md`, `API.md`, `SUPABASE_SETUP.md`) & service/schema contract tests
- [x] **Live Supabase Deployment & Security Verification** (Project `lzvmwesptvraqnyappkg` linked, migrations `0001`–`0007` + `seed.sql` applied, Edge Functions `ai-assistant` & `admin-provision-librarian` deployed, live RLS/concurrency/Realtime/Playwright suites verified)

## Phase 3 — Core Circulation, Profiles, Renewals & Reminders

- [x] Secure librarian/admin profile management (`librarian_profiles` RLS + `AdminSettingsPage` + `useAuthStore`) and student status protection trigger (`202612160001`)
- [x] Complete student directory with live borrowing history modal, overdue tracking, and Supabase-persisted suspend/activate (`ManageStudentsPage`)
- [x] Live admin dashboard statistics via `get_librarian_analytics` RPC & Supabase Realtime (`AdminDashboardPage`)
- [x] QR-based issue & return (`TransactionsPage`, `return_copy_by_qr` RPC), 14-day borrowing period, database-enforced max 3 active books/student, and ₹0/day overdue fine
- [x] Student renewal requests & librarian approval queue (`renewal_requests`, `request_loan_renewal`, `review_renewal_request`)
- [x] Duplicate-proof 5-day, 1-day, due-date, and overdue reminders (`loan_reminders`, `process_due_date_reminders_and_overdues`, `process-reminders` Edge Function)
- [x] Unified Student & Admin Notification Centers (`/student/notifications`, `/admin/notifications`) + simplified 1-tap student QR navigation
- [x] Strictly separated Student (`/login`, `/signup`, `/verify-email`) and Library Staff (`/admin/login`, `/admin/dashboard`, `/admin/renewals`) portals with Golden Key OTP verification, floating sidebar, and Dashboard V22 bento motion design

## Phase 4 — Complete Gemini AI Librarian Integration

- [x] Verified Free-tier Gemini API model (`gemini-3.5-flash-lite` primary, `gemini-3.5-flash` / `gemini-flash-lite-latest` fallback, configurable via `GEMINI_MODEL`)
- [x] Database-grounded 5-tool retrieval architecture (`search_catalog_books`, `get_book_location_and_copies`, `get_rack_books`, `get_personalized_recommendations`, `get_library_rules`) + deterministic RLS private account handler (zero student PII sent to Gemini)
- [x] Persistent `chat_sessions` & `chat_messages` (`src/services/supabase/chatService.ts`) with parent-session RLS isolation and English / Telugu / Telugu-English multilingual support
- [x] Interactive AI Book Cards (`SafeMarkdown`, Favorite, explicit Reserve, View Book, Navigate to 3D Shelf), Copy/Retry controls, and persistent per-user PostgreSQL HTTP `429` rate limiting (`202612090007_ai_assistant_hardening.sql`)
- [x] Live AI & 34-route Playwright verification plus `docs/AI_ASSISTANT.md`

## Phase 5 — Production Hosting

- [ ] Verify production Vercel deployment after owner approval
