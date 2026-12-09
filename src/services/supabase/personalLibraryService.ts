import { requireSupabaseClient } from '@/lib/supabase/client'
import type { Database } from '@/types/database'
import type { ReadingList } from '@/types/library'
import { mapReadingListRows } from './mappers'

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

export async function fetchPersonalLibraryState(params: {
  userId: string
  bookUuidToKey: Map<string, string>
}): Promise<{
  favoriteIds: string[]
  readingLists: ReadingList[]
  readingProgressByBookId: Record<string, number>
  recentlyViewedIds: string[]
  interests: string[]
}> {
  const supabase = requireSupabaseClient()
  const [favRes, listsRes, progRes, interRes, interestRes] = await Promise.all([
    supabase.from('favorites').select('book_id').eq('student_id', params.userId),
    supabase
      .from('reading_lists')
      .select('*')
      .eq('student_id', params.userId)
      .order('updated_at', { ascending: false }),
    supabase
      .from('reading_progress')
      .select('book_id, progress_pct')
      .eq('student_id', params.userId),
    supabase
      .from('book_interactions')
      .select('book_id')
      .eq('student_id', params.userId)
      .order('created_at', { ascending: false })
      .limit(12),
    supabase.from('user_interests').select('subject').eq('student_id', params.userId),
  ])

  for (const res of [favRes, listsRes, progRes, interRes, interestRes]) {
    if (res.error) throw new Error(res.error.message)
  }

  const listRows = (listsRes.data ?? []) as Database['public']['Tables']['reading_lists']['Row'][]
  const listIds = listRows.map((l) => l.id)
  const { data: listItems, error: liErr } = listIds.length
    ? await supabase.from('reading_list_items').select('*').in('reading_list_id', listIds)
    : { data: [], error: null }
  if (liErr) throw new Error(liErr.message)

  const progressMap: Record<string, number> = {}
  for (const row of (progRes.data ?? []) as Array<{ book_id: string; progress_pct: number }>) {
    const key = params.bookUuidToKey.get(row.book_id) ?? row.book_id
    progressMap[key] = row.progress_pct
  }

  const seenRecent = new Set<string>()
  const recentKeys: string[] = []
  for (const row of (interRes.data ?? []) as Array<{ book_id: string }>) {
    const key = params.bookUuidToKey.get(row.book_id) ?? row.book_id
    if (!seenRecent.has(key)) {
      seenRecent.add(key)
      recentKeys.push(key)
    }
  }

  return {
    favoriteIds: ((favRes.data ?? []) as Array<{ book_id: string }>).map(
      (r) => params.bookUuidToKey.get(r.book_id) ?? r.book_id,
    ),
    readingLists: mapReadingListRows(
      listRows,
      (listItems ?? []) as Database['public']['Tables']['reading_list_items']['Row'][],
      params.bookUuidToKey,
    ),
    readingProgressByBookId: progressMap,
    recentlyViewedIds: recentKeys,
    interests: ((interestRes.data ?? []) as Array<{ subject: string }>).map((i) => i.subject),
  }
}

export async function toggleFavoriteInDb(
  userId: string,
  bookIdOrLegacy: string,
  nextFavoriteState: boolean,
): Promise<void> {
  const supabase = requireSupabaseClient()
  const bookUuid = await resolveBookUuid(bookIdOrLegacy)
  if (nextFavoriteState) {
    const { error } = await supabase
      .from('favorites')
      .upsert({ student_id: userId, book_id: bookUuid }, { onConflict: 'student_id,book_id' })
    if (error) throw new Error(error.message)
  } else {
    const { error } = await supabase
      .from('favorites')
      .delete()
      .eq('student_id', userId)
      .eq('book_id', bookUuid)
    if (error) throw new Error(error.message)
  }
}

export async function upsertReadingProgressInDb(
  userId: string,
  bookIdOrLegacy: string,
  progressPct: number,
): Promise<void> {
  const supabase = requireSupabaseClient()
  const bookUuid = await resolveBookUuid(bookIdOrLegacy)
  const clamped = Math.max(0, Math.min(100, Math.round(progressPct)))

  const { error } = await supabase
    .from('reading_progress')
    .upsert({ student_id: userId, book_id: bookUuid, progress_pct: clamped })
  if (error) throw new Error(error.message)

  // Keep active loan reading_progress synchronized if the student currently borrows this book
  await supabase
    .from('loans')
    .update({ reading_progress: clamped })
    .eq('student_id', userId)
    .eq('book_id', bookUuid)
    .is('returned_at', null)
}

export async function createReadingListInDb(
  userId: string,
  name: string,
  description: string,
): Promise<ReadingList> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('reading_lists')
    .insert({ student_id: userId, name, description })
    .select('*')
    .single()
  if (error) throw new Error(error.message)
  const row = data as Database['public']['Tables']['reading_lists']['Row']
  return {
    id: row.id,
    studentId: row.student_id,
    name: row.name,
    description: row.description,
    bookIds: [],
    updatedAt: row.updated_at.slice(0, 10),
  }
}

export async function addBookToReadingListInDb(
  listId: string,
  bookIdOrLegacy: string,
): Promise<void> {
  const supabase = requireSupabaseClient()
  const bookUuid = await resolveBookUuid(bookIdOrLegacy)
  const { error } = await supabase
    .from('reading_list_items')
    .upsert(
      { reading_list_id: listId, book_id: bookUuid },
      { onConflict: 'reading_list_id,book_id' },
    )
  if (error) throw new Error(error.message)
}

export async function removeBookFromReadingListInDb(
  listId: string,
  bookIdOrLegacy: string,
): Promise<void> {
  const supabase = requireSupabaseClient()
  const bookUuid = await resolveBookUuid(bookIdOrLegacy)
  const { error } = await supabase
    .from('reading_list_items')
    .delete()
    .eq('reading_list_id', listId)
    .eq('book_id', bookUuid)
  if (error) throw new Error(error.message)
}

export async function recordBookInteractionInDb(
  userId: string,
  bookIdOrLegacy: string,
  interactionType: 'view' | 'search_click' | 'navigate' | 'qr_scan',
): Promise<void> {
  const supabase = requireSupabaseClient()
  const bookUuid = await resolveBookUuid(bookIdOrLegacy)
  const { error } = await supabase.from('book_interactions').insert({
    student_id: userId,
    book_id: bookUuid,
    interaction_type: interactionType,
  })
  if (error) throw new Error(error.message)
}

export async function fetchDatabaseRecommendations(
  bookUuidToKey: Map<string, string>,
  limit = 14,
): Promise<Array<{ bookId: string; score: number; reason: string }>> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase.rpc('recommend_books_for_student', { p_limit: limit })
  if (error) throw new Error(error.message)
  return ((data ?? []) as Array<{ book_id: string; score: number; reason: string }>).map((row) => ({
    bookId: bookUuidToKey.get(row.book_id) ?? row.book_id,
    score: Number(row.score),
    reason: row.reason,
  }))
}
