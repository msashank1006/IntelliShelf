-- IntelliShelf Phase 2 — Normalized PostgreSQL Schema Migration
-- Creates extensions, domain enums, user management, normalized catalog,
-- single-floor 3D library layout, physical copy inventory, QR registry,
-- transactional circulation, personal library, notifications, and audit logs.

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------------
-- 1. Domain Enums
-- ---------------------------------------------------------------------------
create type public.app_role as enum ('student', 'librarian');
create type public.book_difficulty as enum ('Beginner', 'Intermediate', 'Advanced');
create type public.copy_status as enum (
  'available',
  'borrowed',
  'reserved',
  'maintenance',
  'lost',
  'missing'
);
create type public.copy_condition as enum ('Excellent', 'Good', 'Fair', 'Needs Repair');
create type public.reservation_status as enum (
  'pending',
  'approved',
  'ready',
  'collected',
  'cancelled',
  'expired'
);
create type public.loan_status as enum ('borrowed', 'returned', 'overdue');
create type public.qr_entity_type as enum (
  'book_copy',
  'rack',
  'checkpoint',
  'entrance',
  'desk'
);

-- Shared updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at := timezone('utc', now());
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. User Management, Roles & Academic Profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  email text not null unique,
  avatar_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create table public.user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'student',
  assigned_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.student_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  student_code text not null unique,
  department text not null default 'Computer Science & Engineering',
  academic_year text not null default '1st Year',
  preferred_difficulty public.book_difficulty not null default 'Intermediate',
  status text not null default 'active' check (status in ('active', 'suspended')),
  onboarding_completed boolean not null default false,
  joined_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_student_profiles_updated_at
  before update on public.student_profiles
  for each row execute function public.set_updated_at();

create table public.librarian_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  staff_code text not null unique,
  title text not null default 'Library Staff',
  desk_location text not null default 'Main Circulation Desk',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_librarian_profiles_updated_at
  before update on public.librarian_profiles
  for each row execute function public.set_updated_at();

-- Auto-provision student account rows on signup; ALWAYS assigns role='student'
-- regardless of any client metadata to strictly prevent self-role escalation.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_student_code text;
begin
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, 'Student'), '@', 1)
  );
  v_student_code := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'student_code'), ''),
    'STU-' || upper(substr(replace(new.id::text, '-', ''), 1, 8))
  );

  insert into public.profiles (id, full_name, email)
  values (new.id, v_name, coalesce(new.email, new.id::text || '@local.invalid'))
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'student')
  on conflict (user_id) do nothing;

  insert into public.student_profiles (
    user_id,
    student_code,
    department,
    academic_year,
    preferred_difficulty
  )
  values (
    new.id,
    v_student_code,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'department'), ''), 'Computer Science & Engineering'),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'academic_year'), ''), '1st Year'),
    'Intermediate'
  )
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 3. Normalized Book Catalog
-- ---------------------------------------------------------------------------
create table public.authors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  subject_tag text not null,
  color_hex text not null default '#2563EB',
  parent_category_id uuid references public.categories (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.books (
  id uuid primary key default gen_random_uuid(),
  legacy_code text unique,
  title text not null check (char_length(trim(title)) >= 1),
  slug text not null unique,
  author_display text not null,
  description text not null,
  subject text not null,
  category text not null,
  difficulty public.book_difficulty not null default 'Intermediate',
  topics text[] not null default '{}',
  edition text,
  publisher text,
  publication_year int check (publication_year is null or (publication_year >= 1800 and publication_year <= 2100)),
  isbn text unique,
  cover_url text,
  cover_storage_path text,
  cover_motif text,
  cover_accent text not null default '#1D4ED8',
  cover_secondary text not null default '#0EA5E9',
  call_number text not null,
  pages int check (pages is null or pages > 0),
  archived_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_books_updated_at
  before update on public.books
  for each row execute function public.set_updated_at();

create table public.book_authors (
  book_id uuid not null references public.books (id) on delete cascade,
  author_id uuid not null references public.authors (id) on delete cascade,
  display_order int not null default 1,
  primary key (book_id, author_id)
);

create table public.book_categories (
  book_id uuid not null references public.books (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  is_primary boolean not null default true,
  primary key (book_id, category_id)
);

create index idx_books_subject on public.books (subject);
create index idx_books_difficulty on public.books (difficulty);
create index idx_books_title_trgm on public.books using gin (title gin_trgm_ops);
create index idx_books_author_trgm on public.books using gin (author_display gin_trgm_ops);
create index idx_books_fts on public.books using gin (
  to_tsvector('english', coalesce(title, '') || ' ' || coalesce(author_display, '') || ' ' || coalesce(subject, '') || ' ' || coalesce(description, ''))
);
create index idx_authors_name_trgm on public.authors using gin (name gin_trgm_ops);

-- ---------------------------------------------------------------------------
-- 4. Single-Floor 3D Library Layout & Navigation Graph
-- ---------------------------------------------------------------------------
create table public.library_layouts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  version int not null default 1 check (version > 0),
  is_active boolean not null default false,
  width_m numeric(6, 2) not null default 34,
  depth_m numeric(6, 2) not null default 24,
  published_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create unique index idx_library_layouts_single_active
  on public.library_layouts (is_active)
  where is_active = true;

create trigger trg_library_layouts_updated_at
  before update on public.library_layouts
  for each row execute function public.set_updated_at();

create table public.library_floors (
  id uuid primary key default gen_random_uuid(),
  layout_id uuid not null references public.library_layouts (id) on delete cascade,
  floor_code text not null,
  level int not null default 0,
  name text not null,
  short_name text not null,
  width numeric(6, 2) not null,
  depth numeric(6, 2) not null,
  elevation_y numeric(6, 2) not null default 0,
  unique (layout_id, floor_code)
);

create table public.library_sections (
  id uuid primary key default gen_random_uuid(),
  layout_id uuid not null references public.library_layouts (id) on delete cascade,
  floor_code text not null,
  section_code text not null,
  name text not null,
  subject_area text not null,
  color text not null,
  x numeric(7, 2) not null,
  z numeric(7, 2) not null,
  width numeric(6, 2) not null,
  depth numeric(6, 2) not null,
  unique (layout_id, section_code)
);

create table public.racks (
  id uuid primary key default gen_random_uuid(),
  layout_id uuid not null references public.library_layouts (id) on delete cascade,
  floor_code text not null,
  section_code text not null,
  rack_code text not null,
  legacy_rack_id text,
  label text not null,
  subject text not null,
  x numeric(7, 2) not null,
  z numeric(7, 2) not null,
  width numeric(6, 2) not null,
  depth numeric(6, 2) not null,
  rotation_y numeric(6, 4) not null default 0,
  shelf_count int not null default 4 check (shelf_count > 0 and shelf_count <= 10),
  access_node_key text not null,
  unique (layout_id, rack_code)
);

create table public.shelves (
  id uuid primary key default gen_random_uuid(),
  rack_id uuid not null references public.racks (id) on delete cascade,
  shelf_number int not null check (shelf_number > 0),
  label text not null,
  capacity int not null default 18 check (capacity > 0),
  subject_tag text not null,
  unique (rack_id, shelf_number)
);

create table public.library_obstacles (
  id uuid primary key default gen_random_uuid(),
  layout_id uuid not null references public.library_layouts (id) on delete cascade,
  floor_code text not null,
  obstacle_code text not null,
  kind text not null,
  label text not null,
  x numeric(7, 2) not null,
  z numeric(7, 2) not null,
  width numeric(6, 2) not null,
  depth numeric(6, 2) not null,
  height numeric(6, 2) not null default 1.5,
  rotation_y numeric(6, 4) not null default 0,
  unique (layout_id, obstacle_code)
);

create table public.navigation_nodes (
  id uuid primary key default gen_random_uuid(),
  layout_id uuid not null references public.library_layouts (id) on delete cascade,
  floor_code text not null,
  node_key text not null,
  label text not null,
  kind text not null,
  x numeric(7, 2) not null,
  z numeric(7, 2) not null,
  is_checkpoint boolean not null default false,
  accessible boolean not null default true,
  unique (layout_id, node_key)
);

create table public.navigation_edges (
  id uuid primary key default gen_random_uuid(),
  layout_id uuid not null references public.library_layouts (id) on delete cascade,
  from_node_key text not null,
  to_node_key text not null,
  weight numeric(7, 3) not null check (weight > 0),
  is_vertical boolean not null default false,
  vertical_kind text check (vertical_kind is null or vertical_kind in ('stairs', 'elevator')),
  accessible boolean not null default true,
  unique (layout_id, from_node_key, to_node_key)
);

-- ---------------------------------------------------------------------------
-- 5. Physical Copies, QR Registry & Derived Availability View
-- ---------------------------------------------------------------------------
create table public.book_copies (
  id uuid primary key default gen_random_uuid(),
  legacy_code text unique,
  book_id uuid not null references public.books (id) on delete restrict,
  accession_number text not null unique,
  floor_code text not null default 'floor-1',
  section_code text not null default 'sec-cs',
  rack_id uuid references public.racks (id) on delete set null,
  shelf_id uuid references public.shelves (id) on delete set null,
  shelf_number int check (shelf_number is null or shelf_number > 0),
  status public.copy_status not null default 'available',
  condition public.copy_condition not null default 'Good',
  qr_identifier text not null unique,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index idx_book_copies_book_id on public.book_copies (book_id);
create index idx_book_copies_status on public.book_copies (status);
create index idx_book_copies_rack_id on public.book_copies (rack_id);

create trigger trg_book_copies_updated_at
  before update on public.book_copies
  for each row execute function public.set_updated_at();

create table public.qr_identifiers (
  id uuid primary key default gen_random_uuid(),
  payload text not null unique,
  payload_version int not null default 1,
  entity_type public.qr_entity_type not null,
  book_copy_id uuid references public.book_copies (id) on delete cascade,
  rack_id uuid references public.racks (id) on delete cascade,
  navigation_node_id uuid references public.navigation_nodes (id) on delete cascade,
  floor_code text not null default 'floor-1',
  label text not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

-- Derived authoritative availability view (never duplicates counts onto books table)
create or replace view public.book_availability_summary
with (security_invoker = true)
as
select
  b.id as book_id,
  count(bc.id)::int as total_copies,
  count(bc.id) filter (where bc.status = 'available')::int as available_copies,
  count(bc.id) filter (where bc.status = 'borrowed')::int as borrowed_copies,
  count(bc.id) filter (where bc.status = 'reserved')::int as reserved_copies,
  count(bc.id) filter (where bc.status = 'maintenance')::int as maintenance_copies,
  count(bc.id) filter (where bc.status in ('lost', 'missing'))::int as lost_copies,
  (
    select c1.id
    from public.book_copies c1
    where c1.book_id = b.id
    order by (c1.status = 'available') desc, (c1.rack_id is not null) desc, c1.accession_number asc
    limit 1
  ) as primary_copy_id,
  (
    select c2.rack_id
    from public.book_copies c2
    where c2.book_id = b.id
    order by (c2.status = 'available') desc, (c2.rack_id is not null) desc, c2.accession_number asc
    limit 1
  ) as primary_rack_id,
  (
    select r.rack_code
    from public.book_copies c3
    join public.racks r on r.id = c3.rack_id
    where c3.book_id = b.id
    order by (c3.status = 'available') desc, (c3.rack_id is not null) desc, c3.accession_number asc
    limit 1
  ) as primary_rack_code,
  (
    select c4.shelf_number
    from public.book_copies c4
    where c4.book_id = b.id
    order by (c4.status = 'available') desc, (c4.rack_id is not null) desc, c4.accession_number asc
    limit 1
  ) as primary_shelf_number
from public.books b
left join public.book_copies bc on bc.book_id = b.id
where b.archived_at is null
group by b.id;

-- ---------------------------------------------------------------------------
-- 6. Transactional Circulation (Loans & Reservations)
-- ---------------------------------------------------------------------------
create table public.loans (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete restrict,
  book_copy_id uuid not null references public.book_copies (id) on delete restrict,
  book_id uuid not null references public.books (id) on delete restrict,
  issued_by uuid references auth.users (id) on delete set null,
  borrowed_at timestamptz not null default timezone('utc', now()),
  due_at timestamptz not null,
  returned_at timestamptz,
  renewal_count int not null default 0 check (renewal_count >= 0 and renewal_count <= 3),
  status public.loan_status not null default 'borrowed',
  reading_progress int not null default 0 check (reading_progress >= 0 and reading_progress <= 100),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check ((returned_at is null and status in ('borrowed', 'overdue')) or (returned_at is not null and status = 'returned'))
);

-- Enforce single active loan per physical copy at DB level
create unique index idx_loans_one_active_per_copy
  on public.loans (book_copy_id)
  where returned_at is null;

create index idx_loans_student_id on public.loans (student_id);
create index idx_loans_status on public.loans (status);

create trigger trg_loans_updated_at
  before update on public.loans
  for each row execute function public.set_updated_at();

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  book_id uuid not null references public.books (id) on delete cascade,
  book_copy_id uuid references public.book_copies (id) on delete set null,
  floor_code text not null default 'floor-1',
  rack_code text,
  shelf_number int,
  pickup_desk text not null default 'Issue & Return Counter',
  status public.reservation_status not null default 'pending',
  created_at timestamptz not null default timezone('utc', now()),
  expires_at timestamptz not null,
  updated_at timestamptz not null default timezone('utc', now())
);

-- Prevent duplicate active reservations for the same book by one student
create unique index idx_reservations_one_active_per_student_book
  on public.reservations (student_id, book_id)
  where status in ('pending', 'approved', 'ready');

create index idx_reservations_student_id on public.reservations (student_id);
create index idx_reservations_status on public.reservations (status);

create trigger trg_reservations_updated_at
  before update on public.reservations
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 7. Personal Library, Recommendations, Notifications, Settings & Audit
-- ---------------------------------------------------------------------------
create table public.favorites (
  student_id uuid not null references public.profiles (id) on delete cascade,
  book_id uuid not null references public.books (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (student_id, book_id)
);

create table public.reading_lists (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(trim(name)) >= 1),
  description text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_reading_lists_updated_at
  before update on public.reading_lists
  for each row execute function public.set_updated_at();

create table public.reading_list_items (
  reading_list_id uuid not null references public.reading_lists (id) on delete cascade,
  book_id uuid not null references public.books (id) on delete cascade,
  position int not null default 0,
  added_at timestamptz not null default timezone('utc', now()),
  primary key (reading_list_id, book_id)
);

create table public.reading_progress (
  student_id uuid not null references public.profiles (id) on delete cascade,
  book_id uuid not null references public.books (id) on delete cascade,
  progress_pct int not null default 0 check (progress_pct >= 0 and progress_pct <= 100),
  current_page int check (current_page is null or current_page >= 0),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (student_id, book_id)
);

create trigger trg_reading_progress_updated_at
  before update on public.reading_progress
  for each row execute function public.set_updated_at();

create table public.user_interests (
  student_id uuid not null references public.profiles (id) on delete cascade,
  subject text not null,
  weight numeric(4, 2) not null default 1.0 check (weight > 0),
  created_at timestamptz not null default timezone('utc', now()),
  primary key (student_id, subject)
);

create table public.book_interactions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  book_id uuid not null references public.books (id) on delete cascade,
  interaction_type text not null check (interaction_type in ('view', 'search_click', 'navigate', 'qr_scan')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index idx_book_interactions_student_time on public.book_interactions (student_id, created_at desc);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  category text not null check (category in ('reservation', 'availability', 'due-date', 'announcement')),
  title text not null,
  message text not null,
  action_route text,
  is_read boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create index idx_notifications_user_unread on public.notifications (user_id, is_read, created_at desc);

create table public.library_settings (
  id int primary key default 1 check (id = 1),
  library_name text not null default 'IntelliShelf Central Academic Library',
  opening_hours text not null default 'Mon-Sat · 08:00 AM - 09:00 PM',
  default_loan_days int not null default 14 check (default_loan_days >= 1 and default_loan_days <= 90),
  max_borrow_limit int not null default 4 check (max_borrow_limit >= 1 and max_borrow_limit <= 20),
  max_reservations_limit int not null default 3 check (max_reservations_limit >= 1 and max_reservations_limit <= 10),
  default_start_node_key text not null default 'node-f1-entrance',
  accessible_route_default boolean not null default false,
  qr_prefix text not null default 'INTELLISHELF:',
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_library_settings_updated_at
  before update on public.library_settings
  for each row execute function public.set_updated_at();

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  entity_table text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index idx_audit_logs_created on public.audit_logs (created_at desc);

create table public.chat_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null default 'Library Inquiry',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_chat_sessions_updated_at
  before update on public.chat_sessions
  for each row execute function public.set_updated_at();

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.chat_sessions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  referenced_book_ids uuid[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now())
);
