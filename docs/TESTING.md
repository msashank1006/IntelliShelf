# Testing & Quality Assurance

## Automated Unit, Schema & Integration Tests (`Vitest` + `Testing Library`)

Run with `npm test`:

- `src/lib/supabase/schemaContract.test.ts`: Verifies RLS enablement across every public table, `SET search_path = public` on all `SECURITY DEFINER` functions, row-level locking on lending/reservation RPCs, and atomic secret-free `seed.sql`.
- `src/components/auth/ProtectedRoute.test.tsx`: Verifies unauthenticated redirects to `/login` and librarian role authorization rejection (`403` guard) when Supabase Auth is active.
- `src/features/assistant/SafeMarkdown.test.tsx`: Verifies XSS-safe Markdown rendering and inert handling of injected HTML tags.
- `src/services/supabase/supabaseServices.test.ts`: Verifies cover MIME/size guards, explicit Postgres RPC error propagation, persistent QR lookup, Edge Function fallback transparency, live Gemini proxy replies, and rate-limit error bubbling.
- `src/features/books/catalogUtils.test.ts`: 102-book catalog search, filtering, and recommendation scoring.
- `src/features/navigation/pathfinding.test.ts`: A* pathfinding, accessible routing, unreachable target checks, and layout validation.
- `src/features/qr/qrCodec.test.ts`: Versioned QR encoding/decoding and invalid payload rejection.
- `src/stores/useLibraryStore.test.ts`: Borrowing/return availability synchronization, reservation duplicate rules, QR roundtrip, and layout-to-navigation synchronization.
- `src/stores/useThemeStore.test.ts` & `src/components/ui/ThemeToggle.test.tsx`: Theme persistence and switcher toggles.

## Live Supabase & Gemini Verification (`Phase 2 & Phase 4`)

Executed against the live remote Supabase project (`lzvmwesptvraqnyappkg`) using provisioned synthetic test accounts (`student.a@intellishelf.test`, `student.b@intellishelf.test`, `librarian@intellishelf.test`):

- **16/16 Live Backend Checks:** Verified auth/forged-metadata immunity, RLS role/cross-student isolation, `reserve_book` `FOR UPDATE` race safety, live Realtime WebSocket synchronization across sessions, circulation RPCs, QR/3D layout/analytics/recommendations, and Edge Function JWT/role gates.
- **12/12 Live AI Integration Checks:** Verified HTTP `401` unauthenticated rejection, `gemini-3.5-flash-lite` model connectivity, exact title/author/rack/shelf grounding, GATE CSE/Algorithms picks, multi-turn follow-up resolution, PostgreSQL `chat_sessions`/`chat_messages` persistence and cross-student RLS isolation, Telugu-English DBMS grounding, deterministic private loan privacy protection, missing-title non-hallucination, prompt-injection defense, and PostgreSQL HTTP `429` rate-limit enforcement.

## End-to-End Browser Suite (`Playwright Chromium`)

Run with `npm run test:e2e -- --workers=1` (pass `E2E_TEST_PASSWORD` in environment when `.env.local` is active):

- Visits all **34 routes** across public, authenticated Student, and authenticated Librarian portals verifying render integrity, zero console/network errors, zero page errors, and zero broken `<img>` elements.
- Exercises search, book details, 3D navigation (`Overview`, `Walkthrough`, `Shelf Locator`), live Gemini AI Librarian + persistent reload + `Navigate -> /navigate`, QR simulation, Student & Librarian dashboards, theme switching, and responsive layouts (`1440×900`, `1280×800`, `768×1024`, `390×844`, `360×800`).

> **Note:** Physical webcam hardware scanning requires a connected camera device; headless tests verify QR simulation, image decoding, and manual entry workflows.
