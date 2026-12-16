import { requireSupabaseClient } from '@/lib/supabase/client'
import type { Database } from '@/types/database'
import type { BookDifficulty, LibrarySettings, Student, SubjectCategory } from '@/types/library'
import { mapSettingsRow, mapStudentProfileRow } from './mappers'

export interface LibrarianAnalyticsSummary {
  totalTitles: number
  totalCopies: number
  availableCopies: number
  borrowedCopies: number
  reservedCopies: number
  maintenanceCopies: number
  totalStudents: number
  activeStudents: number
  suspendedStudents: number
  activeLoans: number
  returnedLoans: number
  overdueLoans: number
  dueTodayLoans: number
  dueWithin5DaysLoans: number
  pendingReservations: number
  pendingRenewals: number
  dailyOverdueFineInr: number
  remindersSent: number
}

export async function fetchLibrarySettingsFromDb(): Promise<LibrarySettings | null> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('library_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return null
  return mapSettingsRow(data as Database['public']['Tables']['library_settings']['Row'])
}

export async function updateLibrarySettingsInDb(
  updates: Partial<LibrarySettings>,
): Promise<LibrarySettings> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('library_settings')
    .update({
      library_name: updates.libraryName,
      opening_hours: updates.openingHours,
      default_loan_days: updates.defaultLoanDays,
      max_borrow_limit: updates.maxBorrowLimit,
      max_reservations_limit: updates.maxReservationsLimit,
      daily_overdue_fine_inr: updates.dailyOverdueFineInr,
      default_start_node_key: updates.defaultStartNodeId,
      accessible_route_default: updates.accessibleRouteDefault,
      qr_prefix: updates.qrPrefix,
    })
    .eq('id', 1)
    .select('*')
    .single()
  if (error) throw new Error(error.message)
  return mapSettingsRow(data as Database['public']['Tables']['library_settings']['Row'])
}

export async function fetchStudentsDirectory(): Promise<Student[]> {
  const supabase = requireSupabaseClient()
  const [
    { data: spRows, error: spErr },
    { data: profRows, error: profErr },
    { data: intRows, error: intErr },
  ] = await Promise.all([
    supabase.from('student_profiles').select('*').order('student_code'),
    supabase.from('profiles').select('id, full_name, email'),
    supabase.from('user_interests').select('student_id, subject'),
  ])

  if (spErr) throw new Error(spErr.message)
  if (profErr) throw new Error(profErr.message)
  if (intErr) throw new Error(intErr.message)

  const profMap = new Map<string, { full_name: string; email: string }>()
  for (const p of (profRows ?? []) as Array<{ id: string; full_name: string; email: string }>) {
    profMap.set(p.id, p)
  }

  const interestsByUser = new Map<string, SubjectCategory[]>()
  for (const i of (intRows ?? []) as Array<{ student_id: string; subject: string }>) {
    const arr = interestsByUser.get(i.student_id) ?? []
    arr.push(i.subject as SubjectCategory)
    interestsByUser.set(i.student_id, arr)
  }

  return ((spRows ?? []) as Database['public']['Tables']['student_profiles']['Row'][]).map((sp) => {
    const prof = profMap.get(sp.user_id)
    return mapStudentProfileRow({
      userId: sp.user_id,
      fullName: prof?.full_name ?? 'Student',
      email: prof?.email ?? '',
      studentCode: sp.student_code,
      department: sp.department,
      academicYear: sp.academic_year,
      preferredDifficulty: sp.preferred_difficulty as BookDifficulty,
      status: sp.status,
      joinedAt: sp.joined_at,
      interests: interestsByUser.get(sp.user_id) ?? [],
    })
  })
}

export async function fetchLibrarianAnalyticsSummary(): Promise<LibrarianAnalyticsSummary> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase.rpc('get_librarian_analytics')
  if (error) throw new Error(error.message)
  return data as unknown as LibrarianAnalyticsSummary
}

export async function setStudentStatusAdminRpc(
  studentUserId: string,
  status: 'active' | 'suspended',
): Promise<void> {
  const supabase = requireSupabaseClient()
  const { error } = await supabase.rpc('librarian_set_student_status', {
    p_student_id: studentUserId,
    p_status: status,
  })
  if (error) throw new Error(error.message)
}

export async function updateLibrarianProfileInDb(params: {
  userId: string
  fullName: string
  title: string
  deskLocation: string
}): Promise<void> {
  const supabase = requireSupabaseClient()
  const [profRes, staffRes] = await Promise.all([
    supabase.from('profiles').update({ full_name: params.fullName.trim() }).eq('id', params.userId),
    supabase
      .from('librarian_profiles')
      .update({
        title: params.title.trim(),
        desk_location: params.deskLocation.trim(),
      })
      .eq('user_id', params.userId),
  ])
  if (profRes.error) throw new Error(profRes.error.message)
  if (staffRes.error) throw new Error(staffRes.error.message)
}

export async function sendAdminAnnouncementRpc(params: {
  title: string
  message: string
  targetStudentId?: string | null
}): Promise<number> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase.rpc('send_admin_announcement', {
    p_title: params.title,
    p_message: params.message,
    p_target_student_id: params.targetStudentId ?? null,
  })
  if (error) throw new Error(error.message)
  return Number(data ?? 0)
}

export async function runReminderProcessorRpc(): Promise<{
  overdueUpdated: number
  remindersCreated: number
  processedAt: string
  emailStatus?: string
}> {
  const supabase = requireSupabaseClient()
  const { data: fnData, error: fnErr } = await supabase.functions.invoke('process-reminders', {
    body: {},
  })
  if (!fnErr && fnData?.ok && fnData.summary) {
    return {
      overdueUpdated: Number(fnData.summary.overdueUpdated ?? 0),
      remindersCreated: Number(fnData.summary.remindersCreated ?? 0),
      processedAt: String(fnData.summary.processedAt ?? new Date().toISOString()),
      emailStatus: fnData.emailDelivery?.status,
    }
  }
  const { data, error } = await supabase.rpc('process_due_date_reminders_and_overdues')
  if (error) throw new Error(error.message)
  const summary = (data ?? {}) as {
    overdueUpdated?: number
    remindersCreated?: number
    processedAt?: string
  }
  return {
    overdueUpdated: Number(summary.overdueUpdated ?? 0),
    remindersCreated: Number(summary.remindersCreated ?? 0),
    processedAt: String(summary.processedAt ?? new Date().toISOString()),
    emailStatus: 'in_app_only_missing_resend_secrets',
  }
}
