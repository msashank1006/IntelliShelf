-- IntelliShelf Phase 3 UI Upgrade — Add totalStudents & dueWithin5DaysLoans to live staff analytics

create or replace function public.get_librarian_analytics()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_today date := (timezone('utc', now()) at time zone 'UTC')::date;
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
    'totalStudents', (select count(*) from public.student_profiles),
    'activeStudents', (select count(*) from public.student_profiles where status = 'active'),
    'suspendedStudents', (select count(*) from public.student_profiles where status = 'suspended'),
    'activeLoans', (select count(*) from public.loans where returned_at is null),
    'returnedLoans', (select count(*) from public.loans where returned_at is not null),
    'overdueLoans', (select count(*) from public.loans where returned_at is null and (due_at at time zone 'UTC')::date < v_today),
    'dueTodayLoans', (select count(*) from public.loans where returned_at is null and (due_at at time zone 'UTC')::date = v_today),
    'dueWithin5DaysLoans', (
      select count(*)
      from public.loans
      where returned_at is null
        and (due_at at time zone 'UTC')::date >= v_today
        and (due_at at time zone 'UTC')::date <= (v_today + 5)
    ),
    'pendingReservations', (select count(*) from public.reservations where status in ('pending', 'approved', 'ready')),
    'pendingRenewals', (select count(*) from public.renewal_requests where status = 'pending'),
    'dailyOverdueFineInr', (select coalesce(daily_overdue_fine_inr, 0) from public.library_settings where id = 1),
    'remindersSent', (select count(*) from public.loan_reminders)
  );
end;
$$;
