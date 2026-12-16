# IntelliShelf

> **Find Smarter. Navigate Faster. Learn Better.**  
> **AI-Powered Smart Library Management and Navigation System**

## Overview

IntelliShelf transforms traditional multi-floor libraries into smart digital learning spaces by connecting book discovery and physical copy availability directly to interactive **3D indoor wayfinding**, **QR shelf verification**, and an **AI library assistant interface**.

> **Live Supabase & Gemini AI Active (`Phase 3 & 4 Complete`):** Complete normalized PostgreSQL schema (`supabase/migrations/202612090001`–`202612160001`), Row Level Security policies, transactional PL/pgSQL RPCs, Storage buckets, Realtime publication, Deno Edge Functions (`ai-assistant`, `admin-provision-librarian`, `process-reminders`), deterministic seed (`supabase/seed.sql`), and typed `@supabase/supabase-js` frontend services are live and verified against project `lzvmwesptvraqnyappkg`.

## Key Features

- **34 Complete Pages & Routes:** Public discovery, authentication/onboarding, refined Student Portal with **Overview**, editorial **Continue Reading**, and artistic **Discover Collections** dashboard views, plus consolidated Librarian Portal.
- **Interactive 3D Library Navigation (`/navigate`):** Genuine Three.js / React Three Fiber single-floor architectural cutaway with **Overview**, simulated **First-Person Walkthrough**, **Shelf Locator**, **Accessible Routing**, and **2D WebGL-free fallback**.
- _*A* Indoor Pathfinding Engine:_* Graph-based multi-floor shortest-path solver that avoids racks and furniture, supports multiple starting landmarks or QR checkpoints, and calculates walking distance and duration.
- **QR Copy & Checkpoint System (`/student/scan`, `/admin/qr`):** Versioned, schema-validated QR payloads (`INTELLISHELF:...`) supporting camera scanning, image upload, manual verification, PNG export, and label printing.
- **Database-Grounded AI Librarian (`/assistant`):** Authenticated server-side Gemini (`gemini-3.5-flash-lite`) assistant using validated PostgreSQL retrieval tools (catalog, live availability, floor/rack/shelf locations, recommendations, rules), deterministic RLS loan/reservation privacy handling, multilingual English & Telugu/Tenglish support, persistent `chat_sessions`/`chat_messages`, rate limiting, and direct 3D shelf navigation.
- **Book-Centric Student Portal & Rule-Based Recommendations:** Top 10 ranked picks carousel, Continue Reading progress tracking, Reading Lists, Favorites, Reservations, Borrowing History, and Notifications.
- **Librarian Management, Circulation & Analytics:** Secure librarian/admin profiles, student records & borrowing history, QR issue/return desk (14-day period, max 3 active books/student, ₹0/day overdue fine), renewal requests & approval queue, automated 5-day/1-day/due-date/overdue reminders, unified notification centers, Recharts visualizations, and CSV export.

## Technology Stack

- **UI & Build:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Motion, Lucide React
- **Backend & Security:** Supabase PostgreSQL 17, Supabase Auth, Supabase Realtime, Supabase Storage, Deno Edge Functions, typed SQL schema & PL/pgSQL RPCs
- **3D & Visualizations:** Three.js, React Three Fiber (`@react-three/fiber`), React Three Drei (`@react-three/drei`), Recharts
- **Routing, State & Forms:** React Router v7, Zustand (`persist`), React Hook Form, Zod
- **QR Tooling:** `qrcode`, `html5-qrcode`
- **Testing & Quality:** Vitest, React Testing Library, Playwright (Chromium), ESLint, Prettier

## Installation & Development

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Copy environment template (optional for local demo):**

   ```bash
   cp .env.example .env.local
   ```

3. **Start the local development server:**

   ```bash
   npm run dev
   ```

4. **Run checks and tests:**

   ```bash
   npm run format:check
   npm run lint
   npm run typecheck
   npm test
   npm run test:e2e
   npm run build
   ```

## Demonstration Access

- **Public Home & Discovery:** `/` and `/explore`
- **Student Portal Demo:** `/student/dashboard` (or click **Student Demo** on `/login`)
- **Librarian Portal Demo:** `/admin/dashboard` (or click **Librarian Demo** on `/login`)
- **Reset Demo Data:** Available in `/student/settings` and `/admin/settings`

## 3D Indoor Navigation Overview

Both the Three.js 3D scene and the A* pathfinding engine read from the same `LibraryLayout` store (`src/data/libraryLayout.ts` + Zustand persistence). Starting positions represent selected landmarks or QR-scanned checkpoints rather than live physical GPS.

## Screenshots

- [Desktop Home](./docs/screenshots/desktop-home.png)
- [Desktop 3D Library Navigation](./docs/screenshots/desktop-navigate-3d.png)
- [Desktop Student Dashboard](./docs/screenshots/desktop-student-dashboard.png)
- [Desktop Librarian Dashboard](./docs/screenshots/desktop-admin-dashboard.png)
- [Tablet 3D Navigation](./docs/screenshots/tablet-navigate.png)
- [Mobile Student Dashboard](./docs/screenshots/mobile-student-dashboard.png)

## Known Limitations

- **Known Limitations & Deployment:** Google AI Studio Free-tier quotas apply (safeguarded by server-side `check_ai_rate_limit(12, 150)`); Gemini responses use deterministic JSON + tool calling rather than SSE streaming for citation validation reliability; production Vercel deployment awaits owner authorization.
- **Physical Camera Tests:** Physical device camera scanning cannot be verified in headless Chromium; deterministic QR simulation and file/manual decoding are verified via unit and Playwright tests.

## Documentation Index

- [AI Assistant Architecture](./docs/AI_ASSISTANT.md)
- [Backend Architecture](./docs/BACKEND.md)
- [PostgreSQL Database Design](./docs/DATABASE.md)
- [Security & RLS Policies](./docs/SECURITY.md)
- [RPC & Edge Function APIs](./docs/API.md)
- [Supabase Setup Guide](./docs/SUPABASE_SETUP.md)
- [Architecture](./docs/ARCHITECTURE.md)
- [Frontend Guide](./docs/FRONTEND.md)
- [3D Navigation & A*](./docs/NAVIGATION.md)
- [Library Layout](./docs/LIBRARY_LAYOUT.md)
- [QR System](./docs/QR_SYSTEM.md)
- [Data Model](./docs/DATA_MODEL.md)
- [Testing](./docs/TESTING.md)
- [Deployment](./docs/DEPLOYMENT.md)
