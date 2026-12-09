import { requireSupabaseClient } from '@/lib/supabase/client'
import type { Database } from '@/types/database'
import type { Book, BookCopy, CopyCondition, CopyStatus, SubjectCategory } from '@/types/library'
import { mapBookRow, mapCopyRow } from './mappers'

const ALLOWED_COVER_MIME = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_COVER_BYTES = 5 * 1024 * 1024

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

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

async function resolveRackUuid(rackIdOrCode: string | null): Promise<string | null> {
  if (!rackIdOrCode) return null
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('racks')
    .select('id')
    .or(`id.eq.${rackIdOrCode},legacy_rack_id.eq.${rackIdOrCode},rack_code.eq.${rackIdOrCode}`)
    .maybeSingle()

  if (error) throw new Error(error.message)
  return (data as { id: string } | null)?.id ?? null
}

/**
 * Fetches full non-archived catalog, copies, and availability summary from PostgreSQL.
 */
export async function fetchCatalogAndInventory(): Promise<{
  books: Book[]
  copies: BookCopy[]
  bookUuidToKey: Map<string, string>
  copyUuidToKey: Map<string, string>
}> {
  const supabase = requireSupabaseClient()
  const [
    { data: bookRows, error: bookErr },
    { data: copyRows, error: copyErr },
    { data: rackRows, error: rackErr },
  ] = await Promise.all([
    supabase.from('books').select('*').is('archived_at', null).order('title', { ascending: true }),
    supabase.from('book_copies').select('*').order('accession_number', { ascending: true }),
    supabase.from('racks').select('id, legacy_rack_id, rack_code'),
  ])

  if (bookErr) throw new Error(bookErr.message)
  if (copyErr) throw new Error(copyErr.message)
  if (rackErr) throw new Error(rackErr.message)

  const typedBooks = (bookRows ?? []) as Database['public']['Tables']['books']['Row'][]
  const typedCopies = (copyRows ?? []) as Database['public']['Tables']['book_copies']['Row'][]
  const typedRacks = (rackRows ?? []) as Array<{
    id: string
    legacy_rack_id: string | null
    rack_code: string
  }>

  const bookUuidToKey = new Map<string, string>()
  for (const row of typedBooks) {
    bookUuidToKey.set(row.id, row.legacy_code ?? row.id)
  }

  const rackUuidToKey = new Map<string, string>()
  for (const r of typedRacks) {
    rackUuidToKey.set(r.id, r.legacy_rack_id ?? r.id)
  }

  const copyUuidToKey = new Map<string, string>()
  for (const c of typedCopies) {
    copyUuidToKey.set(c.id, c.legacy_code ?? c.id)
  }

  return {
    books: typedBooks.map(mapBookRow),
    copies: typedCopies.map((c) => mapCopyRow(c, bookUuidToKey, rackUuidToKey)),
    bookUuidToKey,
    copyUuidToKey,
  }
}

/**
 * Server-side paginated and filtered catalog query backed by Supabase PostgreSQL indexes.
 */
export async function searchBooksPaginated(params: {
  query?: string
  subject?: SubjectCategory | 'All'
  difficulty?: string
  sortBy?: 'title-asc' | 'title-desc' | 'newest'
  page?: number
  pageSize?: number
}): Promise<{ books: Book[]; total: number }> {
  const supabase = requireSupabaseClient()
  const page = Math.max(1, params.page ?? 1)
  const pageSize = Math.max(1, Math.min(48, params.pageSize ?? 12))
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  let q = supabase.from('books').select('*', { count: 'exact' }).is('archived_at', null)

  const term = (params.query ?? '').trim()
  if (term) {
    q = q.or(
      `title.ilike.%${term}%,author_display.ilike.%${term}%,subject.ilike.%${term}%,isbn.ilike.%${term}%,call_number.ilike.%${term}%`,
    )
  }

  if (params.subject && params.subject !== 'All') {
    q = q.eq('subject', params.subject)
  }

  if (params.difficulty && params.difficulty !== 'All') {
    q = q.eq('difficulty', params.difficulty as Database['public']['Enums']['book_difficulty'])
  }

  if (params.sortBy === 'title-desc') {
    q = q.order('title', { ascending: false })
  } else if (params.sortBy === 'newest') {
    q = q.order('publication_year', { ascending: false, nullsFirst: false })
  } else {
    q = q.order('title', { ascending: true })
  }

  const { data, count, error } = await q.range(from, to)
  if (error) throw new Error(error.message)

  return {
    books: ((data ?? []) as Database['public']['Tables']['books']['Row'][]).map(mapBookRow),
    total: count ?? 0,
  }
}

/**
 * Creates or updates a catalog book title (Librarian authorized via RLS).
 */
export async function upsertBookInDb(book: Book): Promise<Book> {
  const supabase = requireSupabaseClient()
  const slug = slugify(`${book.title}-${book.id}`)
  const { data, error } = await supabase
    .from('books')
    .upsert(
      {
        legacy_code: book.id,
        title: book.title,
        slug,
        author_display: book.author,
        description: book.description,
        subject: book.subject,
        category: book.category,
        difficulty: book.difficulty,
        topics: book.topics,
        edition: book.edition ?? null,
        publisher: book.publisher ?? null,
        publication_year: book.publicationYear ?? null,
        isbn: book.isbn ?? null,
        cover_url: book.coverUrl ?? null,
        cover_motif: book.coverMotif ?? null,
        cover_accent: book.coverAccent,
        cover_secondary: book.coverSecondary,
        call_number: book.callNumber,
        pages: book.pages ?? null,
      },
      { onConflict: 'legacy_code' },
    )
    .select('*')
    .single()

  if (error) throw new Error(error.message)
  return mapBookRow(data as Database['public']['Tables']['books']['Row'])
}

/**
 * Safely archives or removes a catalog title (archives when loans/history reference it).
 */
export async function archiveOrDeleteBookInDb(bookIdOrLegacy: string): Promise<void> {
  const supabase = requireSupabaseClient()
  const bookUuid = await resolveBookUuid(bookIdOrLegacy)
  const { count } = await supabase
    .from('book_copies')
    .select('id', { count: 'exact', head: true })
    .eq('book_id', bookUuid)

  if ((count ?? 0) > 0) {
    const { error } = await supabase
      .from('books')
      .update({ archived_at: new Date().toISOString() })
      .eq('id', bookUuid)
    if (error) throw new Error(error.message)
    return
  }

  const { error } = await supabase.from('books').delete().eq('id', bookUuid)
  if (error) throw new Error(error.message)
}

/**
 * Inserts or updates a physical copy record (Librarian authorized via RLS).
 */
export async function upsertCopyInDb(copy: BookCopy): Promise<void> {
  const supabase = requireSupabaseClient()
  const [bookUuid, rackUuid] = await Promise.all([
    resolveBookUuid(copy.bookId),
    resolveRackUuid(copy.rackId),
  ])

  const { error } = await supabase.from('book_copies').upsert(
    {
      legacy_code: copy.id,
      book_id: bookUuid,
      accession_number: copy.accessionNumber,
      floor_code: copy.floorId,
      section_code: copy.sectionId,
      rack_id: rackUuid,
      shelf_number: copy.shelfNumber,
      status: copy.status as CopyStatus,
      condition: copy.condition as CopyCondition,
      qr_identifier: copy.qrCodeValue,
    },
    { onConflict: 'accession_number' },
  )
  if (error) throw new Error(error.message)
}

/**
 * Validates a scanned QR payload directly against persisted qr_identifiers & physical inventory.
 */
export async function lookupQRCodeInDatabase(rawPayload: string): Promise<{
  found: boolean
  entityType?: Database['public']['Enums']['qr_entity_type']
  label?: string
  copyAccession?: string
}> {
  const supabase = requireSupabaseClient()
  const { data, error } = await supabase
    .from('qr_identifiers')
    .select('entity_type, label, book_copy_id')
    .eq('payload', rawPayload.trim())
    .maybeSingle()

  if (error) throw new Error(error.message)
  if (!data) return { found: false }

  const row = data as {
    entity_type: Database['public']['Enums']['qr_entity_type']
    label: string
    book_copy_id: string | null
  }
  return {
    found: true,
    entityType: row.entity_type,
    label: row.label,
    copyAccession: row.book_copy_id ?? undefined,
  }
}

/**
 * Validates MIME type and size before uploading book cover artwork to Supabase Storage (`book-covers`).
 */
export async function uploadBookCoverFile(file: File, bookKey: string): Promise<string> {
  if (!ALLOWED_COVER_MIME.has(file.type)) {
    throw new Error('Only JPEG, PNG, or WebP cover images are permitted.')
  }
  if (file.size > MAX_COVER_BYTES) {
    throw new Error('Book cover file must be 5 MB or smaller.')
  }

  const supabase = requireSupabaseClient()
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
  const path = `${slugify(bookKey)}-${Date.now()}.${ext}`

  const { error } = await supabase.storage.from('book-covers').upload(path, file, {
    contentType: file.type,
    upsert: true,
  })
  if (error) throw new Error(error.message)

  const { data } = supabase.storage.from('book-covers').getPublicUrl(path)
  return data.publicUrl
}
