-- IntelliShelf Phase 2 — Harden Trigger Function Execution & Scoped Policies

-- Trigger functions must never be directly executable via PostgREST /rest/v1/rpc/*
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.sync_loan_reading_progress() from public, anon, authenticated;

-- Restrict personalized recommendation RPC to authenticated accounts (anon uses catalog views)
revoke all on function public.recommend_books_for_student(int) from public, anon;
grant execute on function public.recommend_books_for_student(int) to authenticated;

-- Tighten anon-exposed SELECT policies so anon never invokes is_librarian()
drop policy if exists "Public read non-archived books" on public.books;
create policy "Public read non-archived books"
  on public.books for select
  to anon, authenticated
  using (archived_at is null or (auth.uid() is not null and public.is_librarian()));

drop policy if exists "Public read layouts" on public.library_layouts;
create policy "Public read layouts"
  on public.library_layouts for select
  to anon, authenticated
  using (is_active = true or (auth.uid() is not null and public.is_librarian()));
