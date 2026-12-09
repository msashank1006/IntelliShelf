# IntelliShelf Security & Authorization Model

## Role Assignment & Privilege Separation

- All public self-registrations execute `public.handle_new_user()` (`SECURITY DEFINER SET search_path = public`), which unconditionally inserts `role = 'student'` into `public.user_roles`.
- Clients hold `SELECT` access on their own `user_roles` row only; zero `INSERT`, `UPDATE`, or `DELETE` RLS policies exist for normal users on `public.user_roles`.
- Librarian privileges may only be provisioned via the server-side `admin-provision-librarian` Edge Function (authenticated librarian claim + `SUPABASE_SERVICE_ROLE_KEY`) or SQL console migration.

## Row Level Security (RLS)

- **100% of public tables** enforce `ENABLE ROW LEVEL SECURITY`.
- **Public Read-Only Scope:** Non-archived `books`, `authors`, `categories`, `book_copies`, active `library_layouts`, `racks`, `shelves`, `navigation_nodes`, `navigation_edges`, and `library_settings` are readable cleanly by anonymous and student visitors.
- **Student Private Scope:** `loans`, `reservations`, `favorites`, `reading_lists`, `reading_list_items`, `reading_progress`, `user_interests`, `book_interactions`, `notifications`, `chat_sessions`, and `chat_messages` strictly require `auth.uid() = student_id` (or `user_id`).
- **Librarian Scope:** Inventory CRUD, layout publishing, student directory overview, circulation issue/return (`borrow_physical_copy`, `return_physical_copy`), reservation status updates, library settings updates, and audit logs require `public.is_librarian() = true`.

## Function Hardening & Credential Hygiene

- Every `SECURITY DEFINER` PostgreSQL function sets explicit `SET search_path = public` and revokes default `PUBLIC` execution before granting explicitly to `authenticated`.
- Storage buckets enforce image MIME validation (`image/jpeg`, `image/png`, `image/webp`) and file size caps.
- Privileged secrets (`SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, database passwords) are restricted to Supabase Edge Function secrets and never prefixed with `VITE_`.

## AI Assistant Security & Privacy

- `ai-assistant` requires a valid Supabase Auth JWT (`401` on unauthenticated calls) and enforces atomic PostgreSQL rate limits (`public.ai_rate_limits` / `check_ai_rate_limit`).
- `chat_messages` RLS enforces parent `chat_sessions` ownership (`cs.user_id = auth.uid()`), preventing cross-student session tampering.
- Personal borrowing and reservation queries are fulfilled deterministically inside Supabase RLS so student emails, IDs, and loan records are not sent to external Gemini Free-tier APIs.
- All tool parameters are schema-validated (no dynamic SQL), returned book references are checked against PostgreSQL, and assistant outputs render through `SafeMarkdown.tsx` without `dangerouslySetInnerHTML`.
