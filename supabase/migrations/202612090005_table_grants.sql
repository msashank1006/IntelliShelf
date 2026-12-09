-- IntelliShelf Phase 2 — Explicit Least-Privilege PostgreSQL Table & Schema Grants
-- PostgreSQL requires explicit schema/table GRANTs in addition to RLS policies.
-- Every grant is scoped to the exact operations allowed under Row Level Security.

grant usage on schema public to anon, authenticated;

-- 1. Public Read-Only Catalog, Layout, QR Registry & Library Settings (anon + authenticated)
grant select on
  public.authors,
  public.categories,
  public.books,
  public.book_authors,
  public.book_categories,
  public.library_layouts,
  public.library_floors,
  public.library_sections,
  public.racks,
  public.shelves,
  public.library_obstacles,
  public.navigation_nodes,
  public.navigation_edges,
  public.book_copies,
  public.qr_identifiers,
  public.library_settings,
  public.book_availability_summary
to anon, authenticated;

-- Librarian-gated catalog/layout/QR/settings writes (enforced strictly via RLS is_librarian())
grant insert, update, delete on
  public.authors,
  public.categories,
  public.books,
  public.book_authors,
  public.book_categories,
  public.library_layouts,
  public.library_floors,
  public.library_sections,
  public.racks,
  public.shelves,
  public.library_obstacles,
  public.navigation_nodes,
  public.navigation_edges,
  public.book_copies,
  public.qr_identifiers
to authenticated;

grant update on public.library_settings to authenticated;

-- 2. Identity & Security Tables (never exposed to anon; user_roles & audit_logs read-only for clients)
grant select, update on public.profiles to authenticated;
grant select, update (department, academic_year, preferred_difficulty, onboarding_completed, updated_at)
  on public.student_profiles to authenticated;
-- Librarians may also manage student account status & codes via RLS update policy; grant status update cleanly:
grant update (status, student_code) on public.student_profiles to authenticated;

grant select on public.user_roles, public.librarian_profiles, public.audit_logs to authenticated;

-- 3. Circulation Tables (direct mutations disallowed; reads gated by auth.uid() / is_librarian())
-- All borrows, returns, reservations, cancellations, and renewals go through SECURITY DEFINER RPCs.
grant select on public.loans, public.reservations to authenticated;

-- 4. Student Personal Library, Notifications & Chat History (authenticated only, gated by RLS)
grant select, insert, update, delete on
  public.favorites,
  public.reading_lists,
  public.reading_list_items,
  public.reading_progress,
  public.user_interests,
  public.book_interactions,
  public.chat_sessions,
  public.chat_messages
to authenticated;

grant select on public.notifications to authenticated;
grant update (is_read) on public.notifications to authenticated;

-- Keep active loan reading_progress synchronized safely when a student updates reading_progress
create or replace function public.sync_loan_reading_progress()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.loans
  set reading_progress = new.progress_pct
  where student_id = new.student_id
    and book_id = new.book_id
    and returned_at is null;
  return new;
end;
$$;

drop trigger if exists trg_sync_loan_reading_progress on public.reading_progress;
create trigger trg_sync_loan_reading_progress
  after insert or update on public.reading_progress
  for each row execute function public.sync_loan_reading_progress();
