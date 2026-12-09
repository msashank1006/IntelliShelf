# IntelliShelf PostgreSQL Database Design

Migrations are located in `supabase/migrations/` and are tracked deterministically in Git.

## Migration Files

1. `supabase/migrations/202612090001_initial_schema.sql`: Core extensions (`pgcrypto`, `pg_trgm`), domain enums, 29 normalized tables, search indexes, and `book_availability_summary` view.
2. `supabase/migrations/202612090002_security_rls_and_functions.sql`: RLS enablement across all tables, least-privilege policies, `is_librarian()` helper, atomic RPC functions, and explicit `REVOKE`/`GRANT` statements.
3. `supabase/migrations/202612090003_storage_buckets.sql`: Configures `book-covers` (5 MB image limit), `library-assets` (10 MB), and `avatars` (2 MB, owner folder isolation).
4. `supabase/migrations/202612090004_realtime_publication.sql`: Publishes `book_copies`, `reservations`, `loans`, `notifications`, and `library_layouts` to `supabase_realtime`.

## Core Entity Groups

- **Identity & Roles:** `profiles`, `user_roles`, `student_profiles`, `librarian_profiles`
- **Catalog:** `books`, `authors`, `categories`, `book_authors`, `book_categories` with full-text `GIN (to_tsvector(...))` and `gin_trgm_ops` indexes
- **Physical Inventory & QR:** `book_copies`, `qr_identifiers`, `book_availability_summary` (`security_invoker = true`)
- **Single-Floor 3D Layout & Graph:** `library_layouts`, `library_floors`, `library_sections`, `racks`, `shelves`, `library_obstacles`, `navigation_nodes`, `navigation_edges`
- **Circulation:** `loans` (partial unique index `idx_loans_one_active_per_copy`), `reservations` (partial unique index `idx_reservations_one_active_per_student_book`)
- **Personal Library & Analytics:** `favorites`, `reading_lists`, `reading_list_items`, `reading_progress`, `user_interests`, `book_interactions`, `notifications`, `library_settings`, `audit_logs`, `chat_sessions`, `chat_messages`

## Deterministic Development Seed (`supabase/seed.sql`)

Generated from `scripts/generateSeedSql.mjs` (reading `src/data/{books,copies,libraryLayout,seedState}.ts`):

- 102 catalog books across 17 subjects
- 238 uniquely barcoded/QR-encoded physical copies
- Single-floor 3D layout (12 racks, 48 shelves, obstacles, 29 navigation nodes, walkable edges)
- Persistent `qr_identifiers` registry for books, racks, and navigation checkpoints
- Contains zero real student PII, passwords, or secrets
