import { requireSupabaseClient } from '@/lib/supabase/client'
import type { Database, ReservationStatusDb } from '@/types/database'
import type {
  BorrowingTransaction,
  Notification,
  Reservation,
  ReservationStatus,
} from '@/types/library'
import { mapLoanRow, mapNotificationRow, mapReservationRow } from './mappers'

async function resolveBookUuid(bookIdOrLegacy: string): Promise<string> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('books')
    .select('id')
    .or(`id.eq.${bookIdOrLegacy},legacy_code.eq.${bookIdOrLegacy}`)
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) throw new Error(`Book not found: ${bookIdOrLegacy}`)
  return (data as { id: string }).id
}

async function resolveCopyUuid(copyIdOrLegacy: string): Promise<string> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('book_copies')
    .select('id')
    .or(
      `id.eq.${copyIdOrLegacy},legacy_code.eq.${copyIdOrLegacy},accession_number.eq.${copyIdOrLegacy}`,
    )
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) throw new Error(`Copy not found: ${copyIdOrLegacy}`)
  return (data as { id: string }).id
}

/**
 * Fetches user-scoped (or librarian full) loans, reservations, and notifications.
 */
export async function fetchCirculationAndNotifications(params: {
  bookUuidToKey: Map<string, string>
  copyUuidToKey: Map<string, string>
}): Promise<{
  transactions: BorrowingTransaction[]
  reservations: Reservation[]
  notifications: Notification[]
}> {
  const supabase = requireSupabaseClient()
  const [
    { data: loanRows, error: loanErr },
    { data: resRows, error: resErr },
    { data: notifRows, error: notifErr },
  ] = await Promise.all([
    supabase.from('loans').select('*').order('borrowed_at', { ascending: false }),
    supabase.from('reservations').select('*').order('created_at', { ascending: false }),
    supabase.from('notifications').select('*').order('created_at', { ascending: false }),
  ])

  if (loanErr) throw new Error(loanErr.message)
  if (resErr) throw new Error(resErr.message)
  if (notifErr) throw new Error(notifErr.message)

  return {
    transactions: ((loanRows ?? []) as Database['public']['Tables']['loans']['Row'][]).map((l) =>
      mapLoanRow(l, params.bookUuidToKey, params.copyUuidToKey),
    ),
    reservations: ((resRows ?? []) as Database['public']['Tables']['reservations']['Row'][]).map(
      (r) => mapReservationRow(r, params.bookUuidToKey, params.copyUuidToKey),
    ),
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
