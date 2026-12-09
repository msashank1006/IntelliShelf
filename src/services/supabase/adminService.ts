import { requireSupabaseClient } from '@/lib/supabase/client'
import type { Database } from '@/types/database'
import type { BookDifficulty, LibrarySettings, Student, SubjectCategory } from '@/types/library'
import { mapSettingsRow, mapStudentProfileRow } from './mappers'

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

export async function fetchLibrarianAnalyticsSummary(): Promise<{
  totalTitles: number
  totalCopies: number
  availableCopies: number
  borrowedCopies: number
  reservedCopies: number
  maintenanceCopies: number
  activeStudents: number
  overdueLoans: number
  pendingReservations: number
}> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase.rpc('get_librarian_analytics')
  if (error) throw new Error(error.message)
  return data as {
    totalTitles: number
    totalCopies: number
    availableCopies: number
    borrowedCopies: number
    reservedCopies: number
    maintenanceCopies: number
    activeStudents: number
    overdueLoans: number
    pendingReservations: number
  }
}
