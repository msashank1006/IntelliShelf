-- IntelliShelf Phase 4 — AI Assistant Security, Session Isolation & Persistent Per-User Rate Limiting

-- 1. Enforce strict parent-session ownership on chat_messages under RLS
drop policy if exists "Users manage own chat messages" on public.chat_messages;
create policy "Users manage own chat messages"
  on public.chat_messages for all
  to authenticated
  using (
    user_id = auth.uid()
    and exists (
      select 1
      from public.chat_sessions cs
      where cs.id = session_id
        and cs.user_id = auth.uid()
    )
  )
  with check (
    user_id = auth.uid()
    and exists (
      select 1
      from public.chat_sessions cs
      where cs.id = session_id
        and cs.user_id = auth.uid()
    )
  );

-- 2. Indexes for fast persistent chat session & message hydration
create index if not exists idx_chat_sessions_user_updated
  on public.chat_sessions (user_id, updated_at desc);

create index if not exists idx_chat_messages_session_created
  on public.chat_messages (session_id, created_at asc);

-- 3. Persistent per-user rate limit bucket for Free-tier Gemini protection
create table if not exists public.ai_rate_limits (
  user_id uuid primary key references auth.users (id) on delete cascade,
  minute_window timestamptz not null default date_trunc('minute', timezone('utc', now())),
  minute_count int not null default 0 check (minute_count >= 0),
  day_window date not null default (timezone('utc', now()))::date,
  day_count int not null default 0 check (day_count >= 0),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.ai_rate_limits enable row level security;

create policy "Users view own AI rate limit status"
  on public.ai_rate_limits for select
  to authenticated
  using (user_id = auth.uid());

grant select on public.ai_rate_limits to authenticated;

-- 4. Atomic row-locked rate-limit check invoked inside ai-assistant Edge Function
create or replace function public.check_ai_rate_limit(
  p_max_per_minute int default 12,
  p_max_per_day int default 150
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_now timestamptz := timezone('utc', now());
  v_minute timestamptz := date_trunc('minute', v_now);
  v_day date := v_now::date;
  v_row public.ai_rate_limits%rowtype;
  v_next_min_count int;
  v_next_day_count int;
  v_retry_sec int;
begin
  if v_uid is null then
    raise exception 'Authentication required for AI rate-limit verification.';
  end if;

  if p_max_per_minute < 1 or p_max_per_minute > 120 or p_max_per_day < 1 or p_max_per_day > 2000 then
    raise exception 'Invalid rate-limit configuration bounds.';
  end if;

  insert into public.ai_rate_limits (user_id, minute_window, minute_count, day_window, day_count, updated_at)
  values (v_uid, v_minute, 0, v_day, 0, v_now)
  on conflict (user_id) do nothing;

  select * into v_row
  from public.ai_rate_limits
  where user_id = v_uid
  for update;

  v_next_min_count := case when v_row.minute_window = v_minute then v_row.minute_count + 1 else 1 end;
  v_next_day_count := case when v_row.day_window = v_day then v_row.day_count + 1 else 1 end;

  if v_next_min_count > p_max_per_minute then
    v_retry_sec := greatest(1, ceil(extract(epoch from (v_minute + interval '1 minute' - v_now)))::int);
    return jsonb_build_object(
      'allowed', false,
      'reason', 'minute_limit_exceeded',
      'retry_after_seconds', v_retry_sec,
      'minute_remaining', 0,
      'day_remaining', greatest(0, p_max_per_day - case when v_row.day_window = v_day then v_row.day_count else 0 end)
    );
  end if;

  if v_next_day_count > p_max_per_day then
    return jsonb_build_object(
      'allowed', false,
      'reason', 'daily_limit_exceeded',
      'retry_after_seconds', 3600,
      'minute_remaining', greatest(0, p_max_per_minute - case when v_row.minute_window = v_minute then v_row.minute_count else 0 end),
      'day_remaining', 0
    );
  end if;

  update public.ai_rate_limits
  set minute_window = v_minute,
      minute_count = v_next_min_count,
      day_window = v_day,
      day_count = v_next_day_count,
      updated_at = v_now
  where user_id = v_uid;

  return jsonb_build_object(
    'allowed', true,
    'reason', null,
    'retry_after_seconds', 0,
    'minute_remaining', greatest(0, p_max_per_minute - v_next_min_count),
    'day_remaining', greatest(0, p_max_per_day - v_next_day_count)
  );
end;
$$;

revoke all on function public.check_ai_rate_limit(int, int) from public, anon;
grant execute on function public.check_ai_rate_limit(int, int) to authenticated;
