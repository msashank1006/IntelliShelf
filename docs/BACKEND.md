# IntelliShelf Backend Architecture

IntelliShelf uses **Supabase** (PostgreSQL 17, Supabase Auth, Supabase Realtime, Supabase Storage, and Deno Edge Functions) as its authoritative backend platform.

## Architectural Principles

- **Authoritative Database State:** Book availability counts (`available`, `borrowed`, `reserved`, `maintenance`, `lost`, `missing`) are derived via `public.book_availability_summary` directly from `public.book_copies` rather than duplicated counters.
- **Transactional Integrity:** Physical lending (`borrow_physical_copy`, `return_physical_copy`), reservation holds (`reserve_book`, `cancel_reservation`), renewals (`renew_loan`), and 3D layout updates (`save_active_library_layout`) execute atomically in PostgreSQL PL/pgSQL functions using row-level locks (`FOR UPDATE` / `FOR UPDATE SKIP LOCKED`).
- **Zero Client Trust:** Public signup triggers assign only `student` privileges inside `handle_new_user()`. Librarian authorization is verified server-side via `public.user_roles` + `public.is_librarian()` on RLS policies, RPCs, Storage policies, and Edge Functions.
- **Live Synchronization:** `AppProviders` initializes Supabase Auth listeners and subscribes to `postgres_changes` across `book_copies`, `reservations`, `loans`, `notifications`, and `library_layouts`.
- **Clean Service Separation:**
  - `src/lib/supabase/client.ts`: Typed `SupabaseClient<Database>` factory using `VITE_SUPABASE_URL` & `VITE_SUPABASE_PUBLISHABLE_KEY`.
  - `src/stores/useAuthStore.ts`: Auth lifecycle, role lookup, profile persistence, and password recovery.
  - `src/services/supabase/*`: Domain services (`catalogService`, `circulationService`, `layoutService`, `personalLibraryService`, `adminService`, `assistantService`, `chatService`, `realtimeSync`, `resolvers`).
  - `supabase/functions/*`: Privileged server-side Deno Edge Functions (`ai-assistant` powered by live Gemini 3.5 Flash-Lite + retrieval tools, and `admin-provision-librarian`).

## Local Preview Fallback Behavior

When `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are unset (e.g., before linking a remote or Docker Supabase instance), `isSupabaseConfigured()` returns `false`, clearly labeling portals as Local Demonstration Mode. Once configured, every database error propagates explicitly without silently masking failures with local demo data. On `/assistant`, unauthenticated visitors receive an explicitly labeled local catalog preview and are prompted to sign in to invoke the live Gemini Edge Function.
