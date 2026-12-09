import { requireSupabaseClient } from '@/lib/supabase/client'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuidString(value: string): boolean {
  return UUID_REGEX.test(value.trim())
}

/**
 * Resolves either a PostgreSQL UUID or a legacy catalog key (`book-001`) to books.id without
 * causing Postgres invalid-UUID cast errors on non-UUID inputs.
 */
export async function resolveBookUuid(bookIdOrLegacy: string): Promise<string> {
  const clean = bookIdOrLegacy.trim()
  if (isUuidString(clean)) return clean

  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('books')
    .select('id')
    .eq('legacy_code', clean)
    .maybeSingle()

  if (error) throw new Error(error.message)
  if (!data) throw new Error(`Book not found: ${clean}`)
  return (data as { id: string }).id
}

/**
 * Resolves a copy UUID, legacy key (`copy-0001`), or accession number (`IS-A1-0001`) to book_copies.id.
 */
export async function resolveCopyUuid(copyIdOrLegacy: string): Promise<string> {
  const clean = copyIdOrLegacy.trim()
  if (isUuidString(clean)) return clean

  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('book_copies')
    .select('id')
    .or(`legacy_code.eq.${clean},accession_number.eq.${clean}`)
    .maybeSingle()

  if (error) throw new Error(error.message)
  if (!data) throw new Error(`Copy not found: ${clean}`)
  return (data as { id: string }).id
}

/**
 * Resolves a rack UUID, legacy rack id (`rack-a1`), or rack code (`A1`) to racks.id.
 */
export async function resolveRackUuid(rackIdOrCode: string | null): Promise<string | null> {
  if (!rackIdOrCode) return null
  const clean = rackIdOrCode.trim()
  if (isUuidString(clean)) return clean

  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('racks')
    .select('id')
    .or(`legacy_rack_id.eq.${clean},rack_code.eq.${clean}`)
    .maybeSingle()

  if (error) throw new Error(error.message)
  return (data as { id: string } | null)?.id ?? null
}
