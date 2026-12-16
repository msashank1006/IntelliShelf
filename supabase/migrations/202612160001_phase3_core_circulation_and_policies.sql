-- IntelliShelf Phase 3 — Core Circulation Policies, Admin Profiles, Renewals, Reminders & Overdue Tracking

-- ---------------------------------------------------------------------------
-- 1. Librarian Profile Self-Management & Student Status Security Hardening
-- ---------------------------------------------------------------------------
drop policy if exists "Librarians update own librarian profile" on public.librarian_profiles;
create policy "Librarians update own librarian profile"
  on public.librarian_profiles for update
  to authenticated
  using (user_id = auth.uid() and public.is_librarian())
  with check (user_id = auth.uid() and public.is_librarian());

-- Only allow librarians to update their display title and desk location directly; staff_code remains immutable
revoke update on public.librarian_profiles from authenticated;
grant update (title, desk_location, updated_at) on public.librarian_profiles to authenticated;

-- Prevent students from modifying their own status or student_code via direct PostgREST PATCH
create or replace function public.guard_student_profile_privileged_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_librarian() then
    if new.status is distinct from old.status then
      raise exception 'Unauthorized: only librarians may change student account status.';
    end if;
    if new.student_code is distinct from old.student_code then
      raise exception 'Unauthorized: only librarians may change student codes.';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.guard_student_profile_privileged_columns() from public, anon, authenticated;

drop trigger if exists trg_guard_student_profile_privileged_columns on public.student_profiles;
create trigger trg_guard_student_profile_privileged_columns
  before update on public.student_profiles
  for each row execute function public.guard_student_profile_privileged_columns();

create or replace function public.librarian_set_student_status(
  p_student_id uuid,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.student_profiles%rowtype;
begin
  if not public.is_librarian() then
    raise exception 'Unauthorized: librarian privileges required.';
  end if;

  if p_status not in ('active', 'suspended') then
    raise exception 'Invalid student status: %.', p_status;
  end if;

  update public.student_profiles
  set status = p_status
  where user_id = p_student_id
  returning * into v_row;

  if not found then
    raise exception 'Student profile not found.';
  end if;

  insert into public.notifications (user_id, category, title, message, action_route)
  values (
    p_student_id,
    'announcement',
    case when p_status = 'suspended' then 'Account suspended' else 'Account reactivated' end,
    case
      when p_status = 'suspended'
        then 'Your library borrowing privileges were paused by a librarian. Contact the circulation desk for details.'
      else 'Your library borrowing privileges have been reactivated.'
    end,
    '/student/settings'
  );

  insert into public.audit_logs (actor_id, action, entity_table, entity_id, details)
  values (
    auth.uid(),
    'SET_STUDENT_STATUS',
    'student_profiles',
    p_student_id::text,
    jsonb_build_object('status', p_status)
  );

  return to_jsonb(v_row);
end;
$$;

revoke all on function public.librarian_set_student_status(uuid, text) from public, anon;
grant execute on function public.librarian_set_student_status(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Library Policy Alignment (14-Day Loan, Max 3 Active Books, INR 0 Fine)
-- ---------------------------------------------------------------------------
alter table public.library_settings
  add column if not exists daily_overdue_fine_inr numeric(8, 2) not null default 0
  check (daily_overdue_fine_inr >= 0);

alter table public.library_settings
  alter column default_loan_days set default 14,
  alter column max_borrow_limit set default 3;

update public.library_settings
set default_loan_days = 14,
    max_borrow_limit = 3,
    daily_overdue_fine_inr = 0
where id = 1;

-- Database-level trigger enforcing max active borrowing limit & student eligibility on every loan insert
create or replace function public.enforce_loan_borrowing_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
  v_limit int;
  v_active_count int;
  v_copy_status public.copy_status;
begin
  select sp.status into v_status
  from public.student_profiles sp
  where sp.user_id = new.student_id;

  if v_status is null then
    raise exception 'Borrowing denied: student profile not found.';
  end if;

  if v_status <> 'active' then
    raise exception 'Borrowing denied: student account is suspended.';
  end if;

  select least(coalesce(max_borrow_limit, 3), 3) into v_limit
  from public.library_settings
  where id = 1;
  v_limit := coalesce(v_limit, 3);

  select count(*)::int into v_active_count
  from public.loans
  where student_id = new.student_id
    and returned_at is null;

  if v_active_count >= v_limit then
    raise exception 'Maximum active borrowing limit (% books) reached for this student.', v_limit;
  end if;

  select status into v_copy_status
  from public.book_copies
  where id = new.book_copy_id;

  if v_copy_status is null then
    raise exception 'Borrowing denied: physical copy not found.';
  end if;

  if v_copy_status in ('borrowed', 'maintenance', 'lost', 'missing') then
    raise exception 'Borrowing denied: physical copy is currently %.', v_copy_status;
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_loan_borrowing_rules() from public, anon, authenticated;

drop trigger if exists trg_enforce_loan_borrowing_rules on public.loans;
create trigger trg_enforce_loan_borrowing_rules
  before insert on public.loans
  for each row execute function public.enforce_loan_borrowing_rules();

-- Update borrow_physical_copy to strictly enforce 3-book cap & 14-day period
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
  v_book_title text;
  v_settings public.library_settings%rowtype;
  v_student_status text;
  v_active_loans int;
  v_limit int;
  v_loan_days int;
  v_loan public.loans%rowtype;
  v_due timestamptz;
begin
  if not public.is_librarian() then
    raise exception 'Unauthorized: only librarians may issue physical copies.';
  end if;

  select status into v_student_status
  from public.student_profiles
  where user_id = p_student_id
  for update;

  if v_student_status is null then
    raise exception 'Student profile not found.';
  end if;
  if v_student_status <> 'active' then
    raise exception 'Student account is suspended.';
  end if;

  select * into v_settings from public.library_settings where id = 1;
  v_limit := least(coalesce(v_settings.max_borrow_limit, 3), 3);
  v_loan_days := coalesce(v_settings.default_loan_days, 14);

  select count(*)::int into v_active_loans
  from public.loans
  where student_id = p_student_id and returned_at is null;

  if v_active_loans >= v_limit then
    raise exception 'Maximum active loan limit (% books) reached.', v_limit;
  end if;

  select * into v_copy
  from public.book_copies
  where id = p_copy_id
  for update;

  if not found then
    raise exception 'Physical copy not found.';
  end if;

  select title into v_book_title from public.books where id = v_copy.book_id;

  if v_copy.status <> 'available' then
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

  v_due := timezone('utc', now()) + make_interval(days => v_loan_days);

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
    coalesce(v_book_title, 'Library copy') || ' (' || v_copy.accession_number || ') is due on ' || to_char(v_due, 'YYYY-MM-DD') || ' (14-day period, ₹0/day overdue fine).',
    '/student/library'
  );

  insert into public.audit_logs (actor_id, action, entity_table, entity_id, details)
  values (
    auth.uid(),
    'BORROW_COPY',
    'loans',
    v_loan.id::text,
    jsonb_build_object(
      'student_id', p_student_id,
      'copy_id', p_copy_id,
      'accession_number', v_copy.accession_number,
      'due_at', v_due,
      'loan_days', v_loan_days,
      'daily_overdue_fine_inr', coalesce(v_settings.daily_overdue_fine_inr, 0)
    )
  );

  return to_jsonb(v_loan);
end;
$$;

-- Update return_physical_copy to notify borrower and record zero-fine audit metadata
create or replace function public.return_physical_copy(p_loan_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_loan public.loans%rowtype;
  v_copy_accession text;
  v_book_title text;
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

  select accession_number into v_copy_accession from public.book_copies where id = v_loan.book_copy_id;
  select title into v_book_title from public.books where id = v_loan.book_id;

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
      'A returned copy of ' || coalesce(v_book_title, 'your reserved title') || ' is now held at the Issue Counter.',
      '/student/library?tab=reservations'
    );
  end if;

  update public.loans
  set returned_at = timezone('utc', now()),
      status = 'returned'
  where id = p_loan_id
  returning * into v_loan;

  -- Auto-close any pending renewal requests for this returned loan
  update public.renewal_requests
  set status = 'cancelled'
  where loan_id = p_loan_id
    and status = 'pending';

  update public.book_copies
  set status = v_next_copy_status
  where id = v_loan.book_copy_id;

  insert into public.notifications (user_id, category, title, message, action_route)
  values (
    v_loan.student_id,
    'due-date',
    'Book return confirmed',
    coalesce(v_book_title, 'Book') || ' (' || coalesce(v_copy_accession, 'copy') || ') has been returned. Overdue fine: ₹0.',
    '/student/library?tab=history'
  );

  insert into public.audit_logs (actor_id, action, entity_table, entity_id, details)
  values (
    auth.uid(),
    'RETURN_COPY',
    'loans',
    v_loan.id::text,
    jsonb_build_object(
      'copy_id', v_loan.book_copy_id,
      'next_status', v_next_copy_status,
      'overdue_fine_inr', 0
    )
  );

  return to_jsonb(v_loan);
end;
$$;

-- QR-based circulation helpers (Librarian Only)
create or replace function public.return_copy_by_qr(p_qr_or_accession text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clean text := trim(coalesce(p_qr_or_accession, ''));
  v_copy_id uuid;
  v_loan_id uuid;
begin
  if not public.is_librarian() then
    raise exception 'Unauthorized: only librarians may process QR returns.';
  end if;

  select bc.id into v_copy_id
  from public.book_copies bc
  left join public.qr_identifiers qi on qi.book_copy_id = bc.id
  where bc.qr_identifier = v_clean
     or qi.payload = v_clean
     or bc.accession_number = v_clean
     or bc.legacy_code = v_clean
     or bc.id::text = v_clean
  limit 1;

  if v_copy_id is null then
    raise exception 'No physical book copy matches the scanned QR code.';
  end if;

  select l.id into v_loan_id
  from public.loans l
  where l.book_copy_id = v_copy_id
    and l.returned_at is null
  limit 1;

  if v_loan_id is null then
    raise exception 'This physical copy does not have an active loan to return.';
  end if;

  return public.return_physical_copy(v_loan_id);
end;
$$;

revoke all on function public.return_copy_by_qr(text) from public, anon;
grant execute on function public.return_copy_by_qr(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Notifications Category Expansion & Renewal Requests Workflow
-- ---------------------------------------------------------------------------
alter table public.notifications
  drop constraint if exists notifications_category_check;

alter table public.notifications
  add constraint notifications_category_check
  check (category in ('reservation', 'availability', 'due-date', 'announcement', 'renewal', 'overdue'));

create table if not exists public.renewal_requests (
  id uuid primary key default gen_random_uuid(),
  loan_id uuid not null references public.loans (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  book_id uuid not null references public.books (id) on delete cascade,
  requested_days int not null default 7 check (requested_days in (7, 14)),
  reason text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewer_note text,
  reviewed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create unique index if not exists idx_renewal_requests_one_pending_per_loan
  on public.renewal_requests (loan_id)
  where status = 'pending';

create index if not exists idx_renewal_requests_student_id on public.renewal_requests (student_id);
create index if not exists idx_renewal_requests_status on public.renewal_requests (status);

drop trigger if exists trg_renewal_requests_updated_at on public.renewal_requests;
create trigger trg_renewal_requests_updated_at
  before update on public.renewal_requests
  for each row execute function public.set_updated_at();

alter table public.renewal_requests enable row level security;

drop policy if exists "Students view own renewal requests or librarians view all" on public.renewal_requests;
create policy "Students view own renewal requests or librarians view all"
  on public.renewal_requests for select
  to authenticated
  using (student_id = auth.uid() or public.is_librarian());

grant select on public.renewal_requests to authenticated;

-- Student submits renewal request; librarian approves or rejects
create or replace function public.request_loan_renewal(
  p_loan_id uuid,
  p_reason text default '',
  p_requested_days int default 7
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_loan public.loans%rowtype;
  v_book_title text;
  v_student_name text;
  v_req public.renewal_requests%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  if p_requested_days not in (7, 14) then
    raise exception 'Renewal extension must be 7 or 14 days.';
  end if;

  select * into v_loan from public.loans where id = p_loan_id for update;
  if not found then
    raise exception 'Loan record not found.';
  end if;

  if v_loan.student_id <> v_uid then
    raise exception 'Unauthorized: you can only request renewals for your own loans.';
  end if;

  if v_loan.returned_at is not null then
    raise exception 'Returned loans cannot be renewed.';
  end if;

  if v_loan.renewal_count >= 2 then
    raise exception 'Maximum renewal limit (2 renewals) reached for this loan.';
  end if;

  if exists (
    select 1 from public.renewal_requests rr
    where rr.loan_id = p_loan_id and rr.status = 'pending'
  ) then
    raise exception 'A renewal request is already pending librarian approval for this loan.';
  end if;

  if exists (
    select 1 from public.reservations r
    where r.book_id = v_loan.book_id
      and r.student_id <> v_loan.student_id
      and r.status in ('pending', 'approved')
  ) then
    raise exception 'Cannot request renewal because another student is waiting in the reservation queue.';
  end if;

  insert into public.renewal_requests (loan_id, student_id, book_id, requested_days, reason, status)
  values (p_loan_id, v_uid, v_loan.book_id, p_requested_days, trim(coalesce(p_reason, '')), 'pending')
  returning * into v_req;

  select title into v_book_title from public.books where id = v_loan.book_id;
  select full_name into v_student_name from public.profiles where id = v_uid;

  -- Notify all librarians of the new renewal request
  insert into public.notifications (user_id, category, title, message, action_route)
  select
    ur.user_id,
    'renewal',
    'New loan renewal request',
    coalesce(v_student_name, 'A student') || ' requested +' || p_requested_days || ' days for ' || coalesce(v_book_title, 'a borrowed book') || '.',
    '/admin/transactions'
  from public.user_roles ur
  where ur.role = 'librarian';

  insert into public.audit_logs (actor_id, action, entity_table, entity_id, details)
  values (
    v_uid,
    'REQUEST_RENEWAL',
    'renewal_requests',
    v_req.id::text,
    jsonb_build_object('loan_id', p_loan_id, 'requested_days', p_requested_days)
  );

  return to_jsonb(v_req);
end;
$$;

revoke all on function public.request_loan_renewal(uuid, text, int) from public, anon;
grant execute on function public.request_loan_renewal(uuid, text, int) to authenticated;

create or replace function public.review_renewal_request(
  p_request_id uuid,
  p_decision text,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req public.renewal_requests%rowtype;
  v_loan public.loans%rowtype;
  v_book_title text;
  v_new_due timestamptz;
begin
  if not public.is_librarian() then
    raise exception 'Unauthorized: only librarians may review renewal requests.';
  end if;

  if p_decision not in ('approved', 'rejected') then
    raise exception 'Decision must be approved or rejected.';
  end if;

  select * into v_req from public.renewal_requests where id = p_request_id for update;
  if not found then
    raise exception 'Renewal request not found.';
  end if;

  if v_req.status <> 'pending' then
    raise exception 'Renewal request has already been %.', v_req.status;
  end if;

  select * into v_loan from public.loans where id = v_req.loan_id for update;
  if not found then
    raise exception 'Associated loan record not found.';
  end if;

  select title into v_book_title from public.books where id = v_req.book_id;

  if p_decision = 'approved' then
    if v_loan.returned_at is not null then
      raise exception 'Loan has already been returned.';
    end if;
    if v_loan.renewal_count >= 2 then
      raise exception 'Maximum renewal limit (2) already reached.';
    end if;

    v_new_due := greatest(v_loan.due_at, timezone('utc', now())) + make_interval(days => v_req.requested_days);

    update public.loans
    set due_at = v_new_due,
        renewal_count = renewal_count + 1,
        status = 'borrowed'
    where id = v_loan.id
    returning * into v_loan;
  end if;

  update public.renewal_requests
  set status = p_decision,
      reviewed_by = auth.uid(),
      reviewer_note = nullif(trim(coalesce(p_note, '')), ''),
      reviewed_at = timezone('utc', now())
  where id = p_request_id
  returning * into v_req;

  insert into public.notifications (user_id, category, title, message, action_route)
  values (
    v_req.student_id,
    'renewal',
    case when p_decision = 'approved' then 'Renewal request approved' else 'Renewal request declined' end,
    case
      when p_decision = 'approved'
        then 'Your renewal for ' || coalesce(v_book_title, 'your book') || ' was approved. New due date: ' || to_char(v_new_due, 'YYYY-MM-DD') || '.'
      else 'Your renewal request for ' || coalesce(v_book_title, 'your book') || ' was declined.' || coalesce(' Note: ' || nullif(trim(coalesce(p_note, '')), ''), '')
    end,
    '/student/library'
  );

  insert into public.audit_logs (actor_id, action, entity_table, entity_id, details)
  values (
    auth.uid(),
    case when p_decision = 'approved' then 'APPROVE_RENEWAL' else 'REJECT_RENEWAL' end,
    'renewal_requests',
    v_req.id::text,
    jsonb_build_object('loan_id', v_req.loan_id, 'decision', p_decision, 'new_due_at', v_new_due)
  );

  return to_jsonb(v_req);
end;
$$;

revoke all on function public.review_renewal_request(uuid, text, text) from public, anon;
grant execute on function public.review_renewal_request(uuid, text, text) to authenticated;

-- Restrict direct renew_loan() execution to librarians only so students use request_loan_renewal()
create or replace function public.renew_loan(p_loan_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_loan public.loans%rowtype;
begin
  if not public.is_librarian() then
    raise exception 'Direct renewal requires librarian approval. Submit a renewal request instead.';
  end if;

  select * into v_loan from public.loans where id = p_loan_id for update;
  if not found then
    raise exception 'Loan not found.';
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

-- ---------------------------------------------------------------------------
-- 4. Duplicate-Proof Automated Reminders (5-Day, 1-Day, Due-Date, Overdue)
-- ---------------------------------------------------------------------------
create table if not exists public.loan_reminders (
  id uuid primary key default gen_random_uuid(),
  loan_id uuid not null references public.loans (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  reminder_type text not null check (reminder_type in ('5_day', '1_day', 'due_date', 'overdue')),
  scheduled_for date not null,
  notification_id uuid references public.notifications (id) on delete set null,
  email_status text not null default 'skipped_no_provider' check (email_status in ('sent', 'pending', 'skipped_no_provider', 'failed')),
  email_error text,
  sent_at timestamptz not null default timezone('utc', now()),
  unique (loan_id, reminder_type)
);

create index if not exists idx_loan_reminders_student on public.loan_reminders (student_id, sent_at desc);

alter table public.loan_reminders enable row level security;

drop policy if exists "Students view own loan reminders or librarians view all" on public.loan_reminders;
create policy "Students view own loan reminders or librarians view all"
  on public.loan_reminders for select
  to authenticated
  using (student_id = auth.uid() or public.is_librarian());

grant select on public.loan_reminders to authenticated;

-- Idempotent overdue status sync & reminder dispatcher
create or replace function public.process_due_date_reminders_and_overdues()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := timezone('utc', now());
  v_today date := (v_now at time zone 'UTC')::date;
  v_overdue_updated int := 0;
  v_reminders_created int := 0;
  v_loan record;
  v_days_left int;
  v_rtype text;
  v_reminder_id uuid;
  v_notif_id uuid;
  v_title text;
  v_msg text;
begin
  -- 1. Transition any past-due active loans to overdue status
  update public.loans
  set status = 'overdue'
  where returned_at is null
    and due_at < v_now
    and status = 'borrowed';

  get diagnostics v_overdue_updated = row_count;

  -- 2. Dispatch duplicate-proof 5-day, 1-day, due-date, and overdue reminders
  for v_loan in
    select
      l.id as loan_id,
      l.student_id,
      l.due_at,
      b.title as book_title,
      bc.accession_number,
      p.full_name as student_name
    from public.loans l
    join public.books b on b.id = l.book_id
    join public.book_copies bc on bc.id = l.book_copy_id
    join public.profiles p on p.id = l.student_id
    where l.returned_at is null
  loop
    v_days_left := (v_loan.due_at at time zone 'UTC')::date - v_today;

    if v_days_left = 5 then
      v_rtype := '5_day';
      v_title := '5-day return reminder';
      v_msg := v_loan.book_title || ' (' || v_loan.accession_number || ') is due in 5 days (' || to_char(v_loan.due_at, 'YYYY-MM-DD') || ').';
    elsif v_days_left = 1 then
      v_rtype := '1_day';
      v_title := '1-day return reminder';
      v_msg := v_loan.book_title || ' (' || v_loan.accession_number || ') is due tomorrow (' || to_char(v_loan.due_at, 'YYYY-MM-DD') || ').';
    elsif v_days_left = 0 then
      v_rtype := 'due_date';
      v_title := 'Book due today';
      v_msg := v_loan.book_title || ' (' || v_loan.accession_number || ') is due today (' || to_char(v_loan.due_at, 'YYYY-MM-DD') || ').';
    elsif v_days_left < 0 then
      v_rtype := 'overdue';
      v_title := 'Overdue book notice';
      v_msg := v_loan.book_title || ' (' || v_loan.accession_number || ') is ' || abs(v_days_left) || ' day(s) overdue (due ' || to_char(v_loan.due_at, 'YYYY-MM-DD') || '). Overdue fine: ₹0/day.';
    else
      v_rtype := null;
    end if;

    if v_rtype is not null then
      insert into public.loan_reminders (
        loan_id,
        student_id,
        reminder_type,
        scheduled_for,
        email_status
      )
      values (
        v_loan.loan_id,
        v_loan.student_id,
        v_rtype,
        v_today,
        'skipped_no_provider'
      )
      on conflict (loan_id, reminder_type) do nothing
      returning id into v_reminder_id;

      if v_reminder_id is not null then
        v_reminders_created := v_reminders_created + 1;

        insert into public.notifications (user_id, category, title, message, action_route)
        values (
          v_loan.student_id,
          case when v_rtype = 'overdue' then 'overdue' else 'due-date' end,
          v_title,
          v_msg,
          '/student/library'
        )
        returning id into v_notif_id;

        update public.loan_reminders
        set notification_id = v_notif_id
        where id = v_reminder_id;

        if v_rtype = 'overdue' then
          insert into public.notifications (user_id, category, title, message, action_route)
          select
            ur.user_id,
            'overdue',
            'Overdue loan alert',
            v_loan.student_name || ' has an overdue loan: ' || v_loan.book_title || ' (' || abs(v_days_left) || 'd overdue, ₹0 fine).',
            '/admin/transactions'
          from public.user_roles ur
          where ur.role = 'librarian';
        end if;
      end if;
    end if;
  end loop;

  return jsonb_build_object(
    'overdueUpdated', v_overdue_updated,
    'remindersCreated', v_reminders_created,
    'processedAt', v_now
  );
end;
$$;

revoke all on function public.process_due_date_reminders_and_overdues() from public, anon;
grant execute on function public.process_due_date_reminders_and_overdues() to authenticated;

-- Librarian announcement broadcast RPC
create or replace function public.send_admin_announcement(
  p_title text,
  p_message text,
  p_target_student_id uuid default null
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count int := 0;
begin
  if not public.is_librarian() then
    raise exception 'Unauthorized: only librarians may send library announcements.';
  end if;

  if char_length(trim(coalesce(p_title, ''))) < 2 or char_length(trim(coalesce(p_message, ''))) < 2 then
    raise exception 'Title and message are required.';
  end if;

  if p_target_student_id is not null then
    insert into public.notifications (user_id, category, title, message, action_route)
    values (p_target_student_id, 'announcement', trim(p_title), trim(p_message), '/student/notifications');
    v_count := 1;
  else
    insert into public.notifications (user_id, category, title, message, action_route)
    select sp.user_id, 'announcement', trim(p_title), trim(p_message), '/student/notifications'
    from public.student_profiles sp
    where sp.status = 'active';
    get diagnostics v_count = row_count;
  end if;

  insert into public.audit_logs (actor_id, action, entity_table, entity_id, details)
  values (
    auth.uid(),
    'SEND_ANNOUNCEMENT',
    'notifications',
    coalesce(p_target_student_id::text, 'all_active_students'),
    jsonb_build_object('title', trim(p_title), 'recipients', v_count)
  );

  return v_count;
end;
$$;

revoke all on function public.send_admin_announcement(text, text, uuid) from public, anon;
grant execute on function public.send_admin_announcement(text, text, uuid) to authenticated;

-- Enhanced live librarian analytics RPC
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
    'suspendedStudents', (select count(*) from public.student_profiles where status = 'suspended'),
    'activeLoans', (select count(*) from public.loans where returned_at is null),
    'returnedLoans', (select count(*) from public.loans where returned_at is not null),
    'overdueLoans', (select count(*) from public.loans where returned_at is null and due_at < timezone('utc', now())),
    'dueTodayLoans', (select count(*) from public.loans where returned_at is null and (due_at at time zone 'UTC')::date = (timezone('utc', now()) at time zone 'UTC')::date),
    'pendingReservations', (select count(*) from public.reservations where status in ('pending', 'approved', 'ready')),
    'pendingRenewals', (select count(*) from public.renewal_requests where status = 'pending'),
    'dailyOverdueFineInr', (select coalesce(daily_overdue_fine_inr, 0) from public.library_settings where id = 1),
    'remindersSent', (select count(*) from public.loan_reminders)
  );
end;
$$;

-- Add Phase 3 tables to Supabase Realtime publication
do $$
declare
  v_table text;
  v_tables text[] := array[
    'renewal_requests',
    'loan_reminders',
    'student_profiles'
  ];
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach v_table in array v_tables loop
      if not exists (
        select 1
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = v_table
      ) then
        execute format('alter publication supabase_realtime add table public.%I', v_table);
      end if;
    end loop;
  end if;
end;
$$;

-- Register pg_cron daily schedule automatically if pg_cron extension is available
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if not exists (select 1 from cron.job where jobname = 'intellishelf-daily-reminders') then
      perform cron.schedule(
        'intellishelf-daily-reminders',
        '0 8 * * *',
        'select public.process_due_date_reminders_and_overdues();'
      );
    end if;
  end if;
exception
  when others then
    -- pg_cron may require superuser on hosted tier; Edge Function / app sync fallback handles execution
    null;
end;
$$;
