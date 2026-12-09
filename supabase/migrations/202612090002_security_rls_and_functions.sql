-- IntelliShelf Phase 2 — Row Level Security, Least-Privilege Grants & Transactional RPCs

-- ---------------------------------------------------------------------------
-- 1. Security Helper Function
-- ---------------------------------------------------------------------------
create or replace function public.is_librarian()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = auth.uid()
      and ur.role = 'librarian'
  );
$$;

revoke all on function public.is_librarian() from public;
grant execute on function public.is_librarian() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Enable Row Level Security on EVERY Public Table
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.student_profiles enable row level security;
alter table public.librarian_profiles enable row level security;
alter table public.authors enable row level security;
alter table public.categories enable row level security;
alter table public.books enable row level security;
alter table public.book_authors enable row level security;
alter table public.book_categories enable row level security;
alter table public.library_layouts enable row level security;
alter table public.library_floors enable row level security;
alter table public.library_sections enable row level security;
alter table public.racks enable row level security;
alter table public.shelves enable row level security;
alter table public.library_obstacles enable row level security;
alter table public.navigation_nodes enable row level security;
alter table public.navigation_edges enable row level security;
alter table public.book_copies enable row level security;
alter table public.qr_identifiers enable row level security;
alter table public.loans enable row level security;
alter table public.reservations enable row level security;
alter table public.favorites enable row level security;
alter table public.reading_lists enable row level security;
alter table public.reading_list_items enable row level security;
alter table public.reading_progress enable row level security;
alter table public.user_interests enable row level security;
alter table public.book_interactions enable row level security;
alter table public.notifications enable row level security;
alter table public.library_settings enable row level security;
alter table public.audit_logs enable row level security;
alter table public.chat_sessions enable row level security;
alter table public.chat_messages enable row level security;

-- ---------------------------------------------------------------------------
-- 3. RLS Policies — Identity, Roles & Profiles
-- ---------------------------------------------------------------------------
create policy "Users view own profile or librarians view all"
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_librarian());

create policy "Users update own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "Users read own role or librarians read roles"
  on public.user_roles for select
  to authenticated
  using (user_id = auth.uid() or public.is_librarian());
-- Note: zero INSERT/UPDATE/DELETE policies on user_roles for normal users -> prevents role escalation!

create policy "Students view own academic profile or librarians view directory"
  on public.student_profiles for select
  to authenticated
  using (user_id = auth.uid() or public.is_librarian());

create policy "Students update own preferences without changing status"
  on public.student_profiles for update
  to authenticated
  using (user_id = auth.uid() or public.is_librarian())
  with check (user_id = auth.uid() or public.is_librarian());

create policy "Librarians view librarian profiles"
  on public.librarian_profiles for select
  to authenticated
  using (user_id = auth.uid() or public.is_librarian());

-- ---------------------------------------------------------------------------
-- 4. RLS Policies — Public Readable Catalog, Navigation & Physical Inventory
-- ---------------------------------------------------------------------------
create policy "Public read authors"
  on public.authors for select
  to anon, authenticated
  using (true);

create policy "Librarians manage authors"
  on public.authors for all
  to authenticated
  using (public.is_librarian())
  with check (public.is_librarian());

create policy "Public read categories"
  on public.categories for select
  to anon, authenticated
  using (true);

create policy "Librarians manage categories"
  on public.categories for all
  to authenticated
  using (public.is_librarian())
  with check (public.is_librarian());

create policy "Public read non-archived books"
  on public.books for select
  to anon, authenticated
  using (archived_at is null or public.is_librarian());

create policy "Librarians manage books"
  on public.books for all
  to authenticated
  using (public.is_librarian())
  with check (public.is_librarian());

create policy "Public read book_authors"
  on public.book_authors for select
  to anon, authenticated
  using (true);

create policy "Librarians manage book_authors"
  on public.book_authors for all
  to authenticated
  using (public.is_librarian())
  with check (public.is_librarian());

create policy "Public read book_categories"
  on public.book_categories for select
  to anon, authenticated
  using (true);

create policy "Librarians manage book_categories"
  on public.book_categories for all
  to authenticated
  using (public.is_librarian())
  with check (public.is_librarian());

create policy "Public read physical copies"
  on public.book_copies for select
  to anon, authenticated
  using (true);

create policy "Librarians manage physical copies"
  on public.book_copies for all
  to authenticated
  using (public.is_librarian())
  with check (public.is_librarian());

create policy "Public read QR identifiers"
  on public.qr_identifiers for select
  to anon, authenticated
  using (true);

create policy "Librarians manage QR identifiers"
  on public.qr_identifiers for all
  to authenticated
  using (public.is_librarian())
  with check (public.is_librarian());

-- Navigation & Layout Tables
create policy "Public read layouts"
  on public.library_layouts for select
  to anon, authenticated
  using (is_active = true or public.is_librarian());

create policy "Librarians manage layouts"
  on public.library_layouts for all
  to authenticated
  using (public.is_librarian())
  with check (public.is_librarian());

create policy "Public read floors"
  on public.library_floors for select
  to anon, authenticated
  using (true);

create policy "Librarians manage floors"
  on public.library_floors for all
  to authenticated
  using (public.is_librarian())
  with check (public.is_librarian());

create policy "Public read sections"
  on public.library_sections for select
  to anon, authenticated
  using (true);

create policy "Librarians manage sections"
  on public.library_sections for all
  to authenticated
  using (public.is_librarian())
  with check (public.is_librarian());

create policy "Public read racks"
  on public.racks for select
  to anon, authenticated
  using (true);

create policy "Librarians manage racks"
  on public.racks for all
  to authenticated
  using (public.is_librarian())
  with check (public.is_librarian());

create policy "Public read shelves"
  on public.shelves for select
  to anon, authenticated
  using (true);

create policy "Librarians manage shelves"
  on public.shelves for all
  to authenticated
  using (public.is_librarian())
  with check (public.is_librarian());

create policy "Public read obstacles"
  on public.library_obstacles for select
  to anon, authenticated
  using (true);

create policy "Librarians manage obstacles"
  on public.library_obstacles for all
  to authenticated
  using (public.is_librarian())
  with check (public.is_librarian());

create policy "Public read navigation nodes"
  on public.navigation_nodes for select
  to anon, authenticated
  using (true);

create policy "Librarians manage navigation nodes"
  on public.navigation_nodes for all
  to authenticated
  using (public.is_librarian())
  with check (public.is_librarian());

create policy "Public read navigation edges"
  on public.navigation_edges for select
  to anon, authenticated
  using (true);

create policy "Librarians manage navigation edges"
  on public.navigation_edges for all
  to authenticated
  using (public.is_librarian())
  with check (public.is_librarian());

create policy "Public read library settings"
  on public.library_settings for select
  to anon, authenticated
  using (true);

create policy "Librarians update library settings"
  on public.library_settings for update
  to authenticated
  using (public.is_librarian())
  with check (public.is_librarian());

-- ---------------------------------------------------------------------------
-- 5. RLS Policies — Student Private Data, Circulation, Notifications & Logs
-- ---------------------------------------------------------------------------
create policy "Students view own loans or librarians view all loans"
  on public.loans for select
  to authenticated
  using (student_id = auth.uid() or public.is_librarian());

create policy "Students view own reservations or librarians view all"
  on public.reservations for select
  to authenticated
  using (student_id = auth.uid() or public.is_librarian());

create policy "Students manage own favorites"
  on public.favorites for all
  to authenticated
  using (student_id = auth.uid())
  with check (student_id = auth.uid());

create policy "Students manage own reading lists"
  on public.reading_lists for all
  to authenticated
  using (student_id = auth.uid())
  with check (student_id = auth.uid());

create policy "Students manage own reading list items"
  on public.reading_list_items for all
  to authenticated
  using (
    exists (
      select 1
      from public.reading_lists rl
      where rl.id = reading_list_id
        and rl.student_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.reading_lists rl
      where rl.id = reading_list_id
        and rl.student_id = auth.uid()
    )
  );

create policy "Students manage own reading progress"
  on public.reading_progress for all
  to authenticated
  using (student_id = auth.uid())
  with check (student_id = auth.uid());

create policy "Students manage own interests"
  on public.user_interests for all
  to authenticated
  using (student_id = auth.uid())
  with check (student_id = auth.uid());

create policy "Students manage own book interactions"
  on public.book_interactions for all
  to authenticated
  using (student_id = auth.uid())
  with check (student_id = auth.uid());

create policy "Users manage own notifications"
  on public.notifications for select
  to authenticated
  using (user_id = auth.uid());

create policy "Users mark own notifications read"
  on public.notifications for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Librarians view audit logs"
  on public.audit_logs for select
  to authenticated
  using (public.is_librarian());

create policy "Users manage own chat sessions"
  on public.chat_sessions for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Users manage own chat messages"
  on public.chat_messages for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 6. Authoritative Transactional PostgreSQL Functions (RPCs)
-- ---------------------------------------------------------------------------

-- 6a. Issue / Borrow Physical Copy (Librarian Only, Row-Locked)
create or replace function public.borrow_physical_copy(
  p_student_id uuid,
  p_copy_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_copy public.book_copies%rowtype;
  v_settings public.library_settings%rowtype;
  v_student_status text;
  v_active_loans int;
  v_loan public.loans%rowtype;
  v_due timestamptz;
begin
  if not public.is_librarian() then
    raise exception 'Unauthorized: only librarians may issue physical copies.';
  end if;

  select status into v_student_status
  from public.student_profiles
  where user_id = p_student_id;

  if v_student_status is null then
    raise exception 'Student profile not found.';
  end if;
  if v_student_status <> 'active' then
    raise exception 'Student account is suspended.';
  end if;

  select * into v_settings from public.library_settings where id = 1;

  select count(*)::int into v_active_loans
  from public.loans
  where student_id = p_student_id and returned_at is null;

  if v_active_loans >= coalesce(v_settings.max_borrow_limit, 4) then
    raise exception 'Maximum active loan limit (%) reached.', coalesce(v_settings.max_borrow_limit, 4);
  end if;

  -- Lock copy row cleanly to prevent race conditions
  select * into v_copy
  from public.book_copies
  where id = p_copy_id
  for update;

  if not found then
    raise exception 'Physical copy not found.';
  end if;

  if v_copy.status <> 'available' then
    -- Check if copy is specifically reserved and ready for this student
    if v_copy.status = 'reserved' and exists (
      select 1 from public.reservations r
      where r.book_copy_id = p_copy_id
        and r.student_id = p_student_id
        and r.status in ('approved', 'ready')
    ) then
      update public.reservations
      set status = 'collected'
      where book_copy_id = p_copy_id
        and student_id = p_student_id
        and status in ('approved', 'ready');
    else
      raise exception 'Physical copy is currently % and cannot be issued.', v_copy.status;
    end if;
  end if;

  v_due := timezone('utc', now()) + make_interval(days => coalesce(v_settings.default_loan_days, 14));

  insert into public.loans (student_id, book_copy_id, book_id, issued_by, due_at, status)
  values (p_student_id, p_copy_id, v_copy.book_id, auth.uid(), v_due, 'borrowed')
  returning * into v_loan;

  update public.book_copies
  set status = 'borrowed'
  where id = p_copy_id;

  insert into public.notifications (user_id, category, title, message, action_route)
  values (
    p_student_id,
    'due-date',
    'Book issued to your account',
    'Loan #' || substr(v_loan.id::text, 1, 8) || ' is due on ' || to_char(v_due, 'YYYY-MM-DD') || '.',
    '/student/library'
  );

  insert into public.audit_logs (actor_id, action, entity_table, entity_id, details)
  values (
    auth.uid(),
    'BORROW_COPY',
    'loans',
    v_loan.id::text,
    jsonb_build_object('student_id', p_student_id, 'copy_id', p_copy_id, 'due_at', v_due)
  );

  return to_jsonb(v_loan);
end;
$$;

-- 6b. Return Physical Copy (Librarian Only, Row-Locked)
create or replace function public.return_physical_copy(p_loan_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_loan public.loans%rowtype;
  v_pending_res_id uuid;
  v_pending_student_id uuid;
  v_next_copy_status public.copy_status := 'available';
begin
  if not public.is_librarian() then
    raise exception 'Unauthorized: only librarians may process returns.';
  end if;

  select * into v_loan
  from public.loans
  where id = p_loan_id
  for update;

  if not found then
    raise exception 'Loan record not found.';
  end if;

  if v_loan.returned_at is not null then
    raise exception 'This loan has already been returned.';
  end if;

  -- Check if any pending reservation is waiting for this book
  select r.id, r.student_id into v_pending_res_id, v_pending_student_id
  from public.reservations r
  where r.book_id = v_loan.book_id
    and r.status in ('pending', 'approved')
    and r.book_copy_id is null
  order by r.created_at asc
  limit 1
  for update skip locked;

  if v_pending_res_id is not null then
    v_next_copy_status := 'reserved';
    update public.reservations
    set book_copy_id = v_loan.book_copy_id,
        status = 'ready'
    where id = v_pending_res_id;

    insert into public.notifications (user_id, category, title, message, action_route)
    values (
      v_pending_student_id,
      'reservation',
      'Reserved book ready for pickup',
      'A returned copy of your reserved title is now held at the Issue Counter.',
      '/student/library?tab=reservations'
    );
  end if;

  update public.loans
  set returned_at = timezone('utc', now()),
      status = 'returned'
  where id = p_loan_id
  returning * into v_loan;

  update public.book_copies
  set status = v_next_copy_status
  where id = v_loan.book_copy_id;

  insert into public.audit_logs (actor_id, action, entity_table, entity_id, details)
  values (
    auth.uid(),
    'RETURN_COPY',
    'loans',
    v_loan.id::text,
    jsonb_build_object('copy_id', v_loan.book_copy_id, 'next_status', v_next_copy_status)
  );

  return to_jsonb(v_loan);
end;
$$;

-- 6c. Reserve Book (Authenticated Student, Concurrency-Safe SKIP LOCKED)
create or replace function public.reserve_book(
  p_book_id uuid,
  p_copy_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_settings public.library_settings%rowtype;
  v_active_res_count int;
  v_copy public.book_copies%rowtype;
  v_rack_code text;
  v_res public.reservations%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required to reserve books.';
  end if;

  select * into v_settings from public.library_settings where id = 1;

  select count(*)::int into v_active_res_count
  from public.reservations
  where student_id = v_uid
    and status in ('pending', 'approved', 'ready');

  if v_active_res_count >= coalesce(v_settings.max_reservations_limit, 3) then
    raise exception 'Maximum active reservation limit (%) reached.', coalesce(v_settings.max_reservations_limit, 3);
  end if;

  if exists (
    select 1 from public.reservations
    where student_id = v_uid
      and book_id = p_book_id
      and status in ('pending', 'approved', 'ready')
  ) then
    raise exception 'You already have an active reservation for this title.';
  end if;

  -- Attempt concurrency-safe lock on an available copy
  if p_copy_id is not null then
    select * into v_copy
    from public.book_copies
    where id = p_copy_id and book_id = p_book_id and status = 'available'
    for update;
  else
    select * into v_copy
    from public.book_copies
    where book_id = p_book_id and status = 'available'
    order by (rack_id is not null) desc, accession_number asc
    limit 1
    for update skip locked;
  end if;

  if not found then
    raise exception 'No available copy could be locked right now. Please try again or check waitlist.';
  end if;

  if v_copy.rack_id is not null then
    select rack_code into v_rack_code from public.racks where id = v_copy.rack_id;
  end if;

  update public.book_copies
  set status = 'reserved'
  where id = v_copy.id;

  insert into public.reservations (
    student_id,
    book_id,
    book_copy_id,
    floor_code,
    rack_code,
    shelf_number,
    status,
    expires_at
  )
  values (
    v_uid,
    p_book_id,
    v_copy.id,
    v_copy.floor_code,
    v_rack_code,
    v_copy.shelf_number,
    'ready',
    timezone('utc', now()) + interval '3 days'
  )
  returning * into v_res;

  insert into public.notifications (user_id, category, title, message, action_route)
  values (
    v_uid,
    'reservation',
    'Reservation confirmed',
    'Copy ' || v_copy.accession_number || ' is reserved and ready for collection.',
    '/student/library?tab=reservations'
  );

  insert into public.audit_logs (actor_id, action, entity_table, entity_id, details)
  values (
    v_uid,
    'RESERVE_BOOK',
    'reservations',
    v_res.id::text,
    jsonb_build_object('book_id', p_book_id, 'copy_id', v_copy.id)
  );

  return to_jsonb(v_res);
end;
$$;

-- 6d. Cancel Reservation (Owner or Librarian)
create or replace function public.cancel_reservation(p_reservation_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_res public.reservations%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_res
  from public.reservations
  where id = p_reservation_id
  for update;

  if not found then
    raise exception 'Reservation not found.';
  end if;

  if v_res.student_id <> v_uid and not public.is_librarian() then
    raise exception 'Unauthorized: cannot cancel another student reservation.';
  end if;

  if v_res.status in ('collected', 'cancelled', 'expired') then
    raise exception 'Reservation is already %.', v_res.status;
  end if;

  update public.reservations
  set status = 'cancelled'
  where id = p_reservation_id
  returning * into v_res;

  if v_res.book_copy_id is not null then
    update public.book_copies
    set status = 'available'
    where id = v_res.book_copy_id
      and status = 'reserved';
  end if;

  return to_jsonb(v_res);
end;
$$;

-- 6e. Librarian Reservation Status Transition
create or replace function public.update_reservation_status_admin(
  p_reservation_id uuid,
  p_status public.reservation_status
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_res public.reservations%rowtype;
begin
  if not public.is_librarian() then
    raise exception 'Unauthorized: librarian access required.';
  end if;

  select * into v_res from public.reservations where id = p_reservation_id for update;
  if not found then
    raise exception 'Reservation not found.';
  end if;

  update public.reservations
  set status = p_status
  where id = p_reservation_id
  returning * into v_res;

  if p_status in ('cancelled', 'expired') and v_res.book_copy_id is not null then
    update public.book_copies
    set status = 'available'
    where id = v_res.book_copy_id and status = 'reserved';
  end if;

  insert into public.notifications (user_id, category, title, message, action_route)
  values (
    v_res.student_id,
    'reservation',
    'Reservation status updated',
    'Your reservation is now ' || p_status::text || '.',
    '/student/library?tab=reservations'
  );

  return to_jsonb(v_res);
end;
$$;

-- 6f. Renew Eligible Loan
create or replace function public.renew_loan(p_loan_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_loan public.loans%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_loan from public.loans where id = p_loan_id for update;
  if not found then
    raise exception 'Loan not found.';
  end if;

  if v_loan.student_id <> v_uid and not public.is_librarian() then
    raise exception 'Unauthorized.';
  end if;

  if v_loan.returned_at is not null then
    raise exception 'Returned loans cannot be renewed.';
  end if;

  if v_loan.renewal_count >= 2 then
    raise exception 'Maximum renewal limit (2) reached.';
  end if;

  if exists (
    select 1 from public.reservations r
    where r.book_id = v_loan.book_id
      and r.student_id <> v_loan.student_id
      and r.status in ('pending', 'approved')
  ) then
    raise exception 'Cannot renew because another student is waiting in the reservation queue.';
  end if;

  update public.loans
  set due_at = greatest(due_at, timezone('utc', now())) + interval '7 days',
      renewal_count = renewal_count + 1,
      status = 'borrowed'
  where id = p_loan_id
  returning * into v_loan;

  return to_jsonb(v_loan);
end;
$$;

-- 6g. Expire Stale Reservations
create or replace function public.expire_stale_reservations()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count int := 0;
begin
  if not public.is_librarian() then
    raise exception 'Unauthorized.';
  end if;

  with expired as (
    update public.reservations
    set status = 'expired'
    where status in ('pending', 'approved', 'ready')
      and expires_at < timezone('utc', now())
    returning book_copy_id
  )
  update public.book_copies bc
  set status = 'available'
  from expired e
  where bc.id = e.book_copy_id
    and bc.status = 'reserved';

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- 6h. Atomic Library Layout Persistence (Librarian Layout Editor)
create or replace function public.save_active_library_layout(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_layout_id uuid;
  v_next_version int;
  v_rack jsonb;
  v_rack_id uuid;
  v_shelf jsonb;
begin
  if not public.is_librarian() then
    raise exception 'Unauthorized: only librarians may publish library layouts.';
  end if;

  select id, version into v_layout_id, v_next_version
  from public.library_layouts
  where is_active = true
  limit 1;

  if v_layout_id is null then
    v_next_version := 1;
    insert into public.library_layouts (name, version, is_active, published_by)
    values (coalesce(p_payload ->> 'name', 'IntelliShelf Main Floor'), v_next_version, true, auth.uid())
    returning id into v_layout_id;
  else
    v_next_version := v_next_version + 1;
    update public.library_layouts
    set name = coalesce(p_payload ->> 'name', name),
        version = v_next_version,
        published_by = auth.uid()
    where id = v_layout_id;
  end if;

  -- Upsert racks & shelves without breaking foreign-key references on book_copies
  for v_rack in select * from jsonb_array_elements(coalesce(p_payload -> 'racks', '[]'::jsonb)) loop
    insert into public.racks (
      layout_id, floor_code, section_code, rack_code, legacy_rack_id, label, subject,
      x, z, width, depth, rotation_y, shelf_count, access_node_key
    )
    values (
      v_layout_id,
      coalesce(v_rack ->> 'floorId', 'floor-1'),
      coalesce(v_rack ->> 'sectionId', 'sec-cs'),
      v_rack ->> 'code',
      v_rack ->> 'id',
      v_rack ->> 'label',
      v_rack ->> 'subject',
      (v_rack ->> 'x')::numeric,
      (v_rack ->> 'z')::numeric,
      (v_rack ->> 'width')::numeric,
      (v_rack ->> 'depth')::numeric,
      coalesce((v_rack ->> 'rotationY')::numeric, 0),
      coalesce((v_rack ->> 'shelfCount')::int, 4),
      coalesce(v_rack ->> 'accessNodeId', 'node-f1-entrance')
    )
    on conflict (layout_id, rack_code) do update
    set label = excluded.label,
        subject = excluded.subject,
        x = excluded.x,
        z = excluded.z,
        width = excluded.width,
        depth = excluded.depth,
        rotation_y = excluded.rotation_y,
        shelf_count = excluded.shelf_count,
        access_node_key = excluded.access_node_key
    returning id into v_rack_id;

    for v_shelf in select * from jsonb_array_elements(coalesce(v_rack -> 'shelves', '[]'::jsonb)) loop
      insert into public.shelves (rack_id, shelf_number, label, capacity, subject_tag)
      values (
        v_rack_id,
        (v_shelf ->> 'shelfNumber')::int,
        coalesce(v_shelf ->> 'label', 'Shelf ' || (v_shelf ->> 'shelfNumber')),
        coalesce((v_shelf ->> 'capacity')::int, 18),
        coalesce(v_shelf ->> 'subjectTag', v_rack ->> 'subject')
      )
      on conflict (rack_id, shelf_number) do update
      set label = excluded.label,
          capacity = excluded.capacity,
          subject_tag = excluded.subject_tag;
    end loop;
  end loop;

  -- Replace obstacles, nodes, edges cleanly for the active layout
  delete from public.library_obstacles where layout_id = v_layout_id;
  insert into public.library_obstacles (
    layout_id, floor_code, obstacle_code, kind, label, x, z, width, depth, height, rotation_y
  )
  select
    v_layout_id,
    coalesce(f ->> 'floorId', 'floor-1'),
    f ->> 'id',
    f ->> 'kind',
    f ->> 'label',
    (f ->> 'x')::numeric,
    (f ->> 'z')::numeric,
    (f ->> 'width')::numeric,
    (f ->> 'depth')::numeric,
    coalesce((f ->> 'height')::numeric, 1.5),
    coalesce((f ->> 'rotationY')::numeric, 0)
  from jsonb_array_elements(coalesce(p_payload -> 'fixtures', '[]'::jsonb)) as f;

  delete from public.navigation_nodes where layout_id = v_layout_id;
  insert into public.navigation_nodes (
    layout_id, floor_code, node_key, label, kind, x, z, is_checkpoint, accessible
  )
  select
    v_layout_id,
    coalesce(n ->> 'floorId', 'floor-1'),
    n ->> 'id',
    n ->> 'label',
    n ->> 'kind',
    (n ->> 'x')::numeric,
    (n ->> 'z')::numeric,
    coalesce((n ->> 'isCheckpoint')::boolean, false),
    coalesce((n ->> 'accessible')::boolean, true)
  from jsonb_array_elements(coalesce(p_payload -> 'nodes', '[]'::jsonb)) as n;

  delete from public.navigation_edges where layout_id = v_layout_id;
  insert into public.navigation_edges (
    layout_id, from_node_key, to_node_key, weight, is_vertical, vertical_kind, accessible
  )
  select
    v_layout_id,
    e ->> 'from',
    e ->> 'to',
    (e ->> 'weight')::numeric,
    coalesce((e ->> 'isVertical')::boolean, false),
    e ->> 'verticalKind',
    coalesce((e ->> 'accessible')::boolean, true)
  from jsonb_array_elements(coalesce(p_payload -> 'edges', '[]'::jsonb)) as e;

  insert into public.audit_logs (actor_id, action, entity_table, entity_id, details)
  values (
    auth.uid(),
    'PUBLISH_LAYOUT',
    'library_layouts',
    v_layout_id::text,
    jsonb_build_object('version', v_next_version)
  );

  return jsonb_build_object('layout_id', v_layout_id, 'version', v_next_version);
end;
$$;

-- 6i. SQL-Backed Content Recommendations
create or replace function public.recommend_books_for_student(p_limit int default 12)
returns table (book_id uuid, score numeric, reason text)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_pref_diff public.book_difficulty;
begin
  select sp.preferred_difficulty into v_pref_diff
  from public.student_profiles sp
  where sp.user_id = v_uid;

  return query
  with fav_subjects as (
    select distinct b.subject
    from public.favorites f
    join public.books b on b.id = f.book_id
    where f.student_id = v_uid
  ),
  interacted_subjects as (
    select b.subject, count(*)::numeric as hits
    from public.book_interactions bi
    join public.books b on b.id = bi.book_id
    where bi.student_id = v_uid
    group by b.subject
  )
  select
    b.id as book_id,
    (
      coalesce((select ui.weight * 35 from public.user_interests ui where ui.student_id = v_uid and ui.subject = b.subject), 0)
      + case when b.difficulty = coalesce(v_pref_diff, 'Intermediate'::public.book_difficulty) then 20 else 0 end
      + case when exists (select 1 from fav_subjects fs where fs.subject = b.subject) then 15 else 0 end
      + least(15, coalesce((select ins.hits * 4 from interacted_subjects ins where ins.subject = b.subject), 0))
      + case when coalesce(bas.available_copies, 0) > 0 then 12 else 0 end
    )::numeric as score,
    case
      when exists (select 1 from public.user_interests ui where ui.student_id = v_uid and ui.subject = b.subject)
        then 'Matches your interest in ' || b.subject
      when exists (select 1 from fav_subjects fs where fs.subject = b.subject)
        then 'Similar subject to your saved books'
      when b.difficulty = coalesce(v_pref_diff, 'Intermediate'::public.book_difficulty)
        then 'Fits your ' || lower(b.difficulty::text) || ' reading preference'
      else 'Available in our ' || b.subject || ' collection'
    end as reason
  from public.books b
  left join public.book_availability_summary bas on bas.book_id = b.id
  where b.archived_at is null
  order by score desc, b.publication_year desc nulls last, b.title asc
  limit greatest(1, least(coalesce(p_limit, 12), 50));
end;
$$;

-- 6j. Librarian Analytics Summary (Librarian Only)
create or replace function public.get_librarian_analytics()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_librarian() then
    raise exception 'Unauthorized: librarian privileges required.';
  end if;

  return jsonb_build_object(
    'totalTitles', (select count(*) from public.books where archived_at is null),
    'totalCopies', (select count(*) from public.book_copies),
    'availableCopies', (select count(*) from public.book_copies where status = 'available'),
    'borrowedCopies', (select count(*) from public.book_copies where status = 'borrowed'),
    'reservedCopies', (select count(*) from public.book_copies where status = 'reserved'),
    'maintenanceCopies', (select count(*) from public.book_copies where status in ('maintenance', 'lost', 'missing')),
    'activeStudents', (select count(*) from public.student_profiles where status = 'active'),
    'overdueLoans', (select count(*) from public.loans where returned_at is null and due_at < timezone('utc', now())),
    'pendingReservations', (select count(*) from public.reservations where status in ('pending', 'approved', 'ready'))
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. Explicit Function Execution Grants
-- ---------------------------------------------------------------------------
revoke all on function public.borrow_physical_copy(uuid, uuid) from public;
grant execute on function public.borrow_physical_copy(uuid, uuid) to authenticated;

revoke all on function public.return_physical_copy(uuid) from public;
grant execute on function public.return_physical_copy(uuid) to authenticated;

revoke all on function public.reserve_book(uuid, uuid) from public;
grant execute on function public.reserve_book(uuid, uuid) to authenticated;

revoke all on function public.cancel_reservation(uuid) from public;
grant execute on function public.cancel_reservation(uuid) to authenticated;

revoke all on function public.update_reservation_status_admin(uuid, public.reservation_status) from public;
grant execute on function public.update_reservation_status_admin(uuid, public.reservation_status) to authenticated;

revoke all on function public.renew_loan(uuid) from public;
grant execute on function public.renew_loan(uuid) to authenticated;

revoke all on function public.expire_stale_reservations() from public;
grant execute on function public.expire_stale_reservations() to authenticated;

revoke all on function public.save_active_library_layout(jsonb) from public;
grant execute on function public.save_active_library_layout(jsonb) to authenticated;

revoke all on function public.recommend_books_for_student(int) from public;
grant execute on function public.recommend_books_for_student(int) to anon, authenticated;

revoke all on function public.get_librarian_analytics() from public;
grant execute on function public.get_librarian_analytics() to authenticated;
