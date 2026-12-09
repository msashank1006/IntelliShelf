# Testing & Quality Assurance

## Automated Unit, Schema & Integration Tests (`Vitest` + `Testing Library`)

Run with `npm test`:

- `src/lib/supabase/schemaContract.test.ts`: Verifies RLS enablement across every public table, `SET search_path = public` on all `SECURITY DEFINER` functions, row-level locking on lending/reservation RPCs, and atomic secret-free `seed.sql`.
- `src/components/auth/ProtectedRoute.test.tsx`: Verifies unauthenticated redirects to `/login` and librarian role authorization rejection (`403` guard) when Supabase Auth is active.
- `src/services/supabase/supabaseServices.test.ts`: Verifies cover MIME/size guards, explicit Postgres RPC error propagation, persistent QR lookup, and Edge Function fallback reporting without fake AI fabrication.
- `src/features/books/catalogUtils.test.ts`: 102-book catalog search, filtering, and recommendation scoring.
- `src/features/navigation/pathfinding.test.ts`: A* pathfinding, accessible routing, unreachable target checks, and layout validation.
- `src/features/qr/qrCodec.test.ts`: Versioned QR encoding/decoding and invalid payload rejection.
- `src/stores/useLibraryStore.test.ts`: Borrowing/return availability synchronization, reservation duplicate rules, QR roundtrip, and layout-to-navigation synchronization.
- `src/stores/useThemeStore.test.ts` & `src/components/ui/ThemeToggle.test.tsx`: Theme persistence and switcher toggles.

## End-to-End Browser Suite (`Playwright Chromium`)

Run with `npm run test:e2e -- --workers=1`:

- Visits all **34 routes** (including `/student/dashboard`, `/student/dashboard/reading`, `/student/dashboard/collections`) verifying render integrity, zero console errors, zero page errors, and zero broken `<img>` elements.
- Exercises search, book details, 3D navigation (`Overview`, `Walkthrough`, `Shelf Locator`), Library Assistant, deterministic QR scanning, theme persistence, and responsive layouts (`1440×900`, `1280×800`, `768×1024`, `390×844`, `360×800`).

> **Note:** Physical webcam hardware scanning and live remote Postgres/RLS execution require a connected camera device or configured `.env.local` Supabase instance respectively.
