import { requireSupabaseClient } from '@/lib/supabase/client'
import type { Database, ReservationStatusDb } from '@/types/database'
import type {
  BorrowingTransaction,
  LoanReminder,
  Notification,
  RenewalRequest,
  Reservation,
  ReservationStatus,
} from '@/types/library'
import {
  mapLoanReminderRow,
  mapLoanRow,
  mapNotificationRow,
  mapRenewalRequestRow,
  mapReservationRow,
} from './mappers'
import { resolveBookUuid, resolveCopyUuid } from './resolvers'

/**
 * Fetches user-scoped (or librarian full) loans, reservations, renewal requests, reminders, and notifications.
 */
export async function fetchCirculationAndNotifications(params: {
  bookUuidToKey: Map<string, string>
  copyUuidToKey: Map<string, string>
}): Promise<{
  transactions: BorrowingTransaction[]
  reservations: Reservation[]
  renewalRequests: RenewalRequest[]
  loanReminders: LoanReminder[]
  notifications: Notification[]
}> {
  const supabase = requireSupabaseClient()
  const [
    { data: loanRows, error: loanErr },
    { data: resRows, error: resErr },
    { data: renewalRows, error: renewalErr },
    { data: reminderRows, error: reminderErr },
    { data: notifRows, error: notifErr },
  ] = await Promise.all([
    supabase.from('loans').select('*').order('borrowed_at', { ascending: false }),
    supabase.from('reservations').select('*').order('created_at', { ascending: false }),
    supabase.from('renewal_requests').select('*').order('created_at', { ascending: false }),
    supabase.from('loan_reminders').select('*').order('sent_at', { ascending: false }),
    supabase.from('notifications').select('*').order('created_at', { ascending: false }),
  ])

  if (loanErr) throw new Error(loanErr.message)
  if (resErr) throw new Error(resErr.message)
  if (renewalErr) throw new Error(renewalErr.message)
  if (reminderErr) throw new Error(reminderErr.message)
  if (notifErr) throw new Error(notifErr.message)

  return {
    transactions: ((loanRows ?? []) as Database['public']['Tables']['loans']['Row'][]).map((l) =>
      mapLoanRow(l, params.bookUuidToKey, params.copyUuidToKey),
    ),
    reservations: ((resRows ?? []) as Database['public']['Tables']['reservations']['Row'][]).map(
      (r) => mapReservationRow(r, params.bookUuidToKey, params.copyUuidToKey),
    ),
    renewalRequests: (
      (renewalRows ?? []) as Database['public']['Tables']['renewal_requests']['Row'][]
    ).map((rr) => mapRenewalRequestRow(rr, params.bookUuidToKey)),
    loanReminders: (
      (reminderRows ?? []) as Database['public']['Tables']['loan_reminders']['Row'][]
    ).map(mapLoanReminderRow),
    notifications: (
      (notifRows ?? []) as Database['public']['Tables']['notifications']['Row'][]
    ).map(mapNotificationRow),
  }
}

/**
 * Concurrency-safe RPC booking a physical copy reservation inside PostgreSQL.
 */
export async function reserveBookRpc(
  bookIdOrLegacy: string,
  copyIdOrLegacy?: string,
): Promise<void> {
  const supabase = requireSupabaseClient()
  const bookUuid = await resolveBookUuid(bookIdOrLegacy)
  const copyUuid = copyIdOrLegacy ? await resolveCopyUuid(copyIdOrLegacy) : null

  const { error } = await supabase.rpc('reserve_book', {
    p_book_id: bookUuid,
    p_copy_id: copyUuid,
  })
  if (error) throw new Error(error.message)
}

export async function cancelReservationRpc(reservationId: string): Promise<void> {
  const supabase = requireSupabaseClient()
  const { error } = await supabase.rpc('cancel_reservation', {
    p_reservation_id: reservationId,
  })
  if (error) throw new Error(error.message)
}

export async function updateReservationStatusRpc(
  reservationId: string,
  status: ReservationStatus,
): Promise<void> {
  const supabase = requireSupabaseClient()
  const dbStatus: ReservationStatusDb = status === 'completed' ? 'collected' : status
  const { error } = await supabase.rpc('update_reservation_status_admin', {
    p_reservation_id: reservationId,
    p_status: dbStatus,
  })
  if (error) throw new Error(error.message)
}

export async function borrowCopyRpc(studentUserId: string, copyIdOrLegacy: string): Promise<void> {
  const supabase = requireSupabaseClient()
  const copyUuid = await resolveCopyUuid(copyIdOrLegacy)
  const { error } = await supabase.rpc('borrow_physical_copy', {
    p_student_id: studentUserId,
    p_copy_id: copyUuid,
  })
  if (error) throw new Error(error.message)
}

export async function returnCopyRpc(loanId: string): Promise<void> {
  const supabase = requireSupabaseClient()
  const { error } = await supabase.rpc('return_physical_copy', {
    p_loan_id: loanId,
  })
  if (error) throw new Error(error.message)
}

export async function renewLoanRpc(loanId: string): Promise<void> {
  const supabase = requireSupabaseClient()
  const { error } = await supabase.rpc('renew_loan', {
    p_loan_id: loanId,
  })
  if (error) throw new Error(error.message)
}

export async function returnCopyByQrRpc(qrOrAccession: string): Promise<void> {
  const supabase = requireSupabaseClient()
  const { error } = await supabase.rpc('return_copy_by_qr', {
    p_qr_or_accession: qrOrAccession,
  })
  if (error) throw new Error(error.message)
}

export async function requestLoanRenewalRpc(params: {
  loanId: string
  reason?: string
  requestedDays?: number
}): Promise<void> {
  const supabase = requireSupabaseClient()
  const { error } = await supabase.rpc('request_loan_renewal', {
    p_loan_id: params.loanId,
    p_reason: params.reason ?? '',
    p_requested_days: params.requestedDays ?? 7,
  })
  if (error) throw new Error(error.message)
}

export async function reviewRenewalRequestRpc(params: {
  requestId: string
  decision: 'approved' | 'rejected'
  note?: string
}): Promise<void> {
  const supabase = requireSupabaseClient()
  const { error } = await supabase.rpc('review_renewal_request', {
    p_request_id: params.requestId,
    p_decision: params.decision,
    p_note: params.note ?? null,
  })
  if (error) throw new Error(error.message)
}

export async function syncDueDateRemindersRpc(): Promise<void> {
  const supabase = requireSupabaseClient()
  await supabase.rpc('process_due_date_reminders_and_overdues')
}

export async function markNotificationReadInDb(notificationId: string): Promise<void> {
  const supabase = requireSupabaseClient()
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)
  if (error) throw new Error(error.message)
}

export async function markAllNotificationsReadInDb(userId: string): Promise<void> {
  const supabase = requireSupabaseClient()
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false)
  if (error) throw new Error(error.message)
}
