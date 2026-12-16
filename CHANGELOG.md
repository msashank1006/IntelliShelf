# Changelog

All notable changes to **IntelliShelf** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [2.4.0-separate-auth-and-v22-ui] - 2026-12-16

### Added & Refined

- **Strictly Separate Authentication Portals:** Split student authentication (`/login`, `/signup`, `/verify-email`) from the dedicated Library Staff Login (`/admin/login`), enforced staff-role verification (`signInStaffWithPassword` rejecting student sessions), updated `ProtectedRoute` redirects (`/login` vs `/admin/login`), and added a discreet footer `Library Staff Portal` link.
- **Golden Key OTP Verification (`src/components/auth/GoldenKeyOtpVerification.tsx`):** Added an original metallic antique-gold SVG key + 6-digit OTP verification flow backed by real Supabase `verifyOtp({ type: 'signup' })` and `resend({ type: 'signup' })`, progressive per-digit tooth shaping, paste/backspace/mobile numeric keyboard support, error shake recovery, and emerald unlock transition.
- **Dashboard V22 Motion & Operational Upgrades:** Upgraded `PortalLayout` with a floating vertically centered Emerald Academia sidebar and smooth `PageTransition`s, added `AnimatedCounter`, `BentoCard`, and `InteractiveLibraryCalendar`, streamlined the 5-item student sidebar (moving read-only QR scanning into `ExplorePage`), launched the 10-item Staff sidebar with dedicated `/admin/renewals` (`OverdueRenewalsPage`) and staff avatar upload (`avatars` bucket), and expanded `get_librarian_analytics()` (`totalStudents`, `dueWithin5DaysLoans`).

## [2.3.0-phase3-circulation] - 2026-12-16

### Added & Verified

- **Phase 3 Database & Security Migration (`supabase/migrations/202612160001_phase3_core_circulation_and_policies.sql`):** Enforced 14-day default loan period, database-level maximum 3 active books per student (`enforce_loan_borrowing_rules` trigger + `borrow_physical_copy`), ₹0/day overdue fine (`daily_overdue_fine_inr`), librarian-only student status/code modification guard, `librarian_profiles` self-update RLS, `renewal_requests` approval workflow, `loan_reminders` duplicate-proof tracking, and `process_due_date_reminders_and_overdues()` + `return_copy_by_qr()` + `send_admin_announcement()` RPCs.
- **Automated Reminder Edge Function (`supabase/functions/process-reminders/`):** Deployed JWT/cron-secured reminder processor dispatching in-app 5-day, 1-day, due-date, and overdue alerts (with Resend email integration ready when `RESEND_API_KEY` and `REMINDER_FROM_EMAIL` are configured).
- **Librarian & Student Portals:** Added Librarian Profile & Policy governance (`AdminSettingsPage`), complete student records & borrowing history modal (`ManageStudentsPage`), live PostgreSQL dashboard analytics (`AdminDashboardPage`), QR Issue/Return & Renewal approval desk (`TransactionsPage`), Student Renewal requests & overdue badges (`MyLibraryPage`), unified Student/Admin Notification Centers (`/student/notifications`, `/admin/notifications`), and 1-tap student QR navigation (`QRScannerPage`, `NavigatePage`).

## [2.2.0-gemini-ai] - 2026-12-09

### Added & Verified

- **Gemini AI Librarian (`supabase/functions/ai-assistant/`):** Activated server-side `GEMINI_API_KEY` integration targeting verified `gemini-3.5-flash-lite` (with `GEMINI_MODEL` override & Free-tier fallback), bounded function calling across 5 PostgreSQL catalog/rack/recommendation/rule tools, and deterministic RLS handling for student loans and reservations (keeping student PII off external AI APIs).
- **AI Hardening & Persistence (`supabase/migrations/202612090007_ai_assistant_hardening.sql`):** Strengthened parent-session RLS on `chat_messages`, added persistent per-user rate limiting (`ai_rate_limits` & `check_ai_rate_limit(12, 150)`), XSS-safe `SafeMarkdown.tsx`, persistent `chatService.ts`, Copy/Retry actions, multilingual English/Telugu-English support, and interactive AI Book Cards wired to Favorite, Reserve, View Book, and 3D Navigation.
- **Race-Safe Logout & Sync Guards (`useAuthStore.ts`, `useLibraryStore.ts`, `PortalLayout.tsx`):** Fixed post-logout private fetch `401` race and stale `refreshIdentity` role resolution across Student -> Logout -> Librarian transitions.
- **Documentation & Live Suites:** Added `docs/AI_ASSISTANT.md`, updated `docs/API.md`, `BACKEND.md`, `SECURITY.md`, `TESTING.md`, `README.md`, `ROADMAP.md`, and verified 12/12 live Gemini AI integration checks alongside 34-route live Playwright verification.

## [2.1.0-live-supabase] - 2026-12-09

### Added & Verified

- **Live Supabase Integration (`lzvmwesptvraqnyappkg`):** Linked remote project via Supabase CLI, pushed Auth/Storage config (`supabase/config.toml`), applied all 6 SQL migrations (`0001`–`0006`), seeded 102 books / 238 copies / 12 racks / 48 shelves / 266 QR identifiers, and deployed both Edge Functions (`ai-assistant`, `admin-provision-librarian`).
- **Least-Privilege Grants & Function Hardening (`0005`, `0006`):** Added explicit PostgreSQL schema/table `GRANT`s, active loan reading-progress trigger (`sync_loan_reading_progress`), `REVOKE ALL` hardening on trigger functions, and `authenticated`-only recommendation RPC access.
- **UUID/Legacy Resolvers & Realtime JWT Auth (`src/services/supabase/resolvers.ts`, `useAuthStore.ts`):** Added UUID format guard preventing PostgreSQL `22P02` cast errors on `book-*`/`copy-*`/`rack-*` routes, synchronized `supabase.realtime.setAuth()` on session hydration, and updated Playwright tests to run end-to-end against live Supabase Auth and PostgreSQL.

## [2.0.0-backend-foundation] - 2026-12-09

### Added

- **Supabase Foundation:** Installed `@supabase/supabase-js` and Supabase CLI (`3.5.0`), configured `supabase/config.toml`, `.env.example`, and typed `Database` schema (`src/types/database.ts`, `src/lib/supabase/client.ts`).
- **PostgreSQL Schema & RLS (`supabase/migrations/*`):** Normalized 29-table schema, derived `book_availability_summary` view, RLS enabled on every public table, zero-escalation `handle_new_user()` trigger, and atomic row-locked circulation/reservation/layout RPCs.
- **Storage, Realtime & Seed:** Configured `book-covers`/`library-assets`/`avatars` buckets, `supabase_realtime` publication, and deterministic 1,115-line `supabase/seed.sql`.
- **Supabase Auth & Services:** Implemented `useAuthStore`, `ProtectedRoute`, wired Auth pages (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/onboarding`), typed Supabase service modules (`src/services/supabase/*`), Edge Functions (`ai-assistant`, `admin-provision-librarian`), and backend docs.

## [1.1.0-frontend] - 2026-12-09

### Added & Refined

- **Simplified Navigation Architecture:** Streamlined student sidebar to 6 primary links with expandable **Dashboard** child links (`Overview`, `Continue Reading`, `Discover Collections`), header Notification Bell dropdown, bottom Profile/Settings anchoring, responsive `DashboardSubNav`, and 5-tab **My Library** consolidation.
- **Editorial Continue Reading (`/student/dashboard/reading`):** Warm ivory/cream showcase (and dark editorial palette) with `Playfair Display` serif typography, scaled active book carousel, live physical copy reading progress tracker, and 3D shelf navigation.
- **Artistic Discover Collections (`/student/dashboard/collections`):** 10 catalog-grounded thematic book carousels (`Handpicked for You`, `Trending in Your Library`, `New Arrivals`, `Beginner-Friendly Books`, `GATE Preparation Collection`, `Programming and Technology`, `AI & ML`, `Engineering and Mathematics`, `Literature and General Reading`, `Hidden Gems`) with live search, subject filters, and cover-inspired spotlight banner.
- **Top 10 Ranked Book Picks Redesign:** Oversized colorful ranking numerals (`1` Purple, `2` Ocean blue, `3` Golden yellow, `4` Emerald green, and complementary shades for `5–10`) positioned behind/beside book covers at 70–90% height.
- **Verified 34 Routes:** Expanded Playwright verification covering desktop, laptop, tablet, and mobile light/dark views across all routes.

## [1.0.0-frontend] - 2026-12-09

### Added

- Complete 32-route frontend application covering Public (7), Auth/Onboarding (5), Student Portal (9), and Librarian Portal (11).
- Provisional IntelliShelf SVG brand suite (`public/brand/logo-light.svg`, `logo-dark.svg`, `logo-compact.svg`, `favicon.svg`).
- 102-book demonstration catalog across 17 academic subjects with 238 uniquely identified physical copies (`src/data/books.ts`, `src/data/copies.ts`).
- 3-floor library layout (`src/data/libraryLayout.ts`) shared across Three.js 3D navigation (`src/features/library-3d/Library3DScene.tsx`), A* pathfinding (`src/features/navigation/pathfinding.ts`), and the 2D/3D Layout Editor (`src/pages/admin/LayoutEditorPage.tsx`).
- Versioned QR payload codec (`src/features/qr/qrCodec.ts`), student QR scanner (`src/pages/student/QRScannerPage.tsx`), and librarian QR generator (`src/pages/admin/QRGeneratorPage.tsx`).
- Unified Zustand demonstration store (`src/stores/useLibraryStore.ts`) synchronizing favorites, loans, returns, reservations, recommendations, QR checkpoints, and layout edits across all portals.
- Comprehensive Vitest unit/integration tests and 32-route Playwright Chromium verification suite.
