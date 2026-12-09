import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2'

export interface GroundedBookRecord {
  bookUuid: string
  bookKey: string
  title: string
  author: string
  subject: string
  category: string
  difficulty: string
  edition: string | null
  isbn: string | null
  callNumber: string
  topics: string[]
  descriptionSnippet: string
  totalCopies: number
  availableCopies: number
  borrowedCopies: number
  reservedCopies: number
  floorCode: string | null
  rackCode: string | null
  rackLabel: string | null
  shelfNumber: number | null
  copies: Array<{
    accessionNumber: string
    status: string
    condition: string
    floorCode: string
    rackCode: string | null
    shelfNumber: number | null
  }>
}

export interface LibraryRulesRecord {
  libraryName: string
  openingHours: string
  defaultLoanDays: number
  maxBorrowLimit: number
  maxReservationsLimit: number
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim())
}

function cleanFilterValue(value: unknown, maxLen = 80): string {
  if (typeof value !== 'string') return ''
  return value
    .replace(/[%_*,()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen)
}

async function hydrateBooksWithAvailability(
  supabase: SupabaseClient,
  bookRows: Array<Record<string, unknown>>,
): Promise<GroundedBookRecord[]> {
  if (bookRows.length === 0) return []
  const uuids = bookRows.map((row) => String(row.id))

  const [{ data: availRows }, { data: copyRows }, { data: rackRows }, { data: floorRows }] =
    await Promise.all([
      supabase
        .from('book_availability_summary')
        .select(
          'book_id, total_copies, available_copies, borrowed_copies, reserved_copies, primary_rack_id, primary_rack_code, primary_shelf_number',
        )
        .in('book_id', uuids),
      supabase
        .from('book_copies')
        .select('book_id, accession_number, status, condition, floor_code, rack_id, shelf_number')
        .in('book_id', uuids)
        .order('accession_number', { ascending: true }),
      supabase.from('racks').select('id, rack_code, label, floor_code'),
      supabase.from('library_floors').select('floor_code, name'),
    ])

  const floorNameByCode = new Map<string, string>()
  for (const f of floorRows ?? []) {
    floorNameByCode.set(String(f.floor_code), String(f.name))
  }

  const rackById = new Map<string, { rack_code: string; label: string; floor_code: string }>()
  for (const rack of rackRows ?? []) {
    rackById.set(String(rack.id), {
      rack_code: String(rack.rack_code),
      label: String(rack.label),
      floor_code: String(rack.floor_code),
    })
  }

  const availByBook = new Map<string, Record<string, unknown>>()
  for (const avail of availRows ?? []) {
    availByBook.set(String(avail.book_id), avail as Record<string, unknown>)
  }

  const copiesByBook = new Map<string, GroundedBookRecord['copies']>()
  for (const copy of copyRows ?? []) {
    const bookUuid = String(copy.book_id)
    const rackInfo = copy.rack_id ? rackById.get(String(copy.rack_id)) : undefined
    const list = copiesByBook.get(bookUuid) ?? []
    if (list.length < 6) {
      list.push({
        accessionNumber: String(copy.accession_number),
        status: String(copy.status),
        condition: String(copy.condition),
        floorCode: String(copy.floor_code),
        rackCode: rackInfo?.rack_code ?? null,
        shelfNumber: copy.shelf_number === null ? null : Number(copy.shelf_number),
      })
      copiesByBook.set(bookUuid, list)
    }
  }

  return bookRows.map((row) => {
    const bookUuid = String(row.id)
    const avail = availByBook.get(bookUuid)
    const primaryRackId = avail?.primary_rack_id ? String(avail.primary_rack_id) : null
    const primaryRack = primaryRackId ? rackById.get(primaryRackId) : undefined
    const bookCopies = copiesByBook.get(bookUuid) ?? []
    const desc = String(row.description ?? '')

    return {
      bookUuid,
      bookKey: row.legacy_code ? String(row.legacy_code) : bookUuid,
      title: String(row.title),
      author: String(row.author_display),
      subject: String(row.subject),
      category: String(row.category),
      difficulty: String(row.difficulty),
      edition: row.edition ? String(row.edition) : null,
      isbn: row.isbn ? String(row.isbn) : null,
      callNumber: String(row.call_number),
      topics: Array.isArray(row.topics) ? row.topics.map(String).slice(0, 6) : [],
      descriptionSnippet: desc.length > 220 ? `${desc.slice(0, 217)}...` : desc,
      totalCopies: Number(avail?.total_copies ?? 0),
      availableCopies: Number(avail?.available_copies ?? 0),
      borrowedCopies: Number(avail?.borrowed_copies ?? 0),
      reservedCopies: Number(avail?.reserved_copies ?? 0),
      floorCode:
        (primaryRack?.floor_code ? floorNameByCode.get(primaryRack.floor_code) : undefined) ??
        (bookCopies[0]?.floorCode ? floorNameByCode.get(bookCopies[0].floorCode) : undefined) ??
        primaryRack?.floor_code ??
        bookCopies[0]?.floorCode ??
        null,
      rackCode:
        (avail?.primary_rack_code ? String(avail.primary_rack_code) : null) ??
        primaryRack?.rack_code ??
        null,
      rackLabel: primaryRack?.label ?? null,
      shelfNumber:
        avail?.primary_shelf_number !== null && avail?.primary_shelf_number !== undefined
          ? Number(avail.primary_shelf_number)
          : null,
      copies: bookCopies,
    }
  })
}

export async function searchCatalogBooks(
  supabase: SupabaseClient,
  args: {
    query?: string
    subject?: string
    category?: string
    difficulty?: string
    onlyAvailable?: boolean
    limit?: number
  },
): Promise<{ books: GroundedBookRecord[]; totalMatched: number }> {
  const limit = Math.min(Math.max(Number(args.limit ?? 6), 1), 8)
  const rawQuery = cleanFilterValue(args.query)
  const subject = cleanFilterValue(args.subject)
  const category = cleanFilterValue(args.category)
  const difficulty = ['Beginner', 'Intermediate', 'Advanced'].includes(
    String(args.difficulty ?? ''),
  )
    ? String(args.difficulty)
    : ''

  let dbQuery = supabase
    .from('books')
    .select(
      'id, legacy_code, title, author_display, description, subject, category, difficulty, topics, edition, isbn, call_number',
    )
    .is('archived_at', null)
    .limit(args.onlyAvailable ? 24 : 18)

  if (difficulty) {
    dbQuery = dbQuery.eq('difficulty', difficulty)
  }
  if (subject) {
    dbQuery = dbQuery.ilike('subject', `%${subject}%`)
  }
  if (category) {
    dbQuery = dbQuery.ilike('category', `%${category}%`)
  }
  if (rawQuery) {
    const tokens = rawQuery
      .split(/\s+/)
      .filter((t) => t.length >= 2)
      .slice(0, 3)
    const primary = tokens[0] ?? rawQuery
    dbQuery = dbQuery.or(
      `title.ilike.%${primary}%,author_display.ilike.%${primary}%,subject.ilike.%${primary}%,category.ilike.%${primary}%,isbn.ilike.%${primary}%,description.ilike.%${primary}%`,
    )
  }

  const { data: rows, error } = await dbQuery.order('title', { ascending: true })
  if (error) throw new Error(error.message)

  let filteredRows = (rows ?? []) as Array<Record<string, unknown>>
  if (rawQuery) {
    const queryTokens = rawQuery
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length >= 2)
    filteredRows = filteredRows
      .map((row) => {
        const haystack = [
          row.title,
          row.author_display,
          row.subject,
          row.category,
          row.isbn,
          Array.isArray(row.topics) ? row.topics.join(' ') : '',
          row.description,
        ]
          .join(' ')
          .toLowerCase()
        const score = queryTokens.reduce(
          (acc, token) => acc + (haystack.includes(token) ? 1 : 0),
          0,
        )
        return { row, score }
      })
      .sort((a, b) => b.score - a.score)
      .map((entry) => entry.row)
  }

  const hydrated = await hydrateBooksWithAvailability(supabase, filteredRows.slice(0, 14))
  const finalBooks = args.onlyAvailable
    ? hydrated.filter((b) => b.availableCopies > 0).slice(0, limit)
    : hydrated.slice(0, limit)

  return {
    books: finalBooks,
    totalMatched: finalBooks.length,
  }
}

export async function getBookLocationAndCopies(
  supabase: SupabaseClient,
  args: { bookKeyOrUuid?: string; titleQuery?: string },
): Promise<{
  book: GroundedBookRecord | null
  alternatives: GroundedBookRecord[]
}> {
  const key = cleanFilterValue(args.bookKeyOrUuid, 64)
  const titleQuery = cleanFilterValue(args.titleQuery, 120)

  let row: Record<string, unknown> | null = null
  if (key) {
    let q = supabase
      .from('books')
      .select(
        'id, legacy_code, title, author_display, description, subject, category, difficulty, topics, edition, isbn, call_number',
      )
      .is('archived_at', null)
    q = isUuid(key) ? q.eq('id', key) : q.eq('legacy_code', key)
    const { data } = await q.maybeSingle()
    row = (data as Record<string, unknown> | null) ?? null
  }

  if (!row && titleQuery) {
    const searchRes = await searchCatalogBooks(supabase, { query: titleQuery, limit: 3 })
    if (searchRes.books.length > 0) {
      const top = searchRes.books[0]
      let alternatives: GroundedBookRecord[] = []
      if (top.availableCopies === 0) {
        const altSearch = await searchCatalogBooks(supabase, {
          subject: top.subject,
          onlyAvailable: true,
          limit: 4,
        })
        alternatives = altSearch.books.filter((b) => b.bookUuid !== top.bookUuid).slice(0, 3)
      }
      return { book: top, alternatives }
    }
  }

  if (!row) return { book: null, alternatives: [] }
  const hydrated = await hydrateBooksWithAvailability(supabase, [row])
  const book = hydrated[0] ?? null
  let alternatives: GroundedBookRecord[] = []
  if (book && book.availableCopies === 0) {
    const altSearch = await searchCatalogBooks(supabase, {
      subject: book.subject,
      onlyAvailable: true,
      limit: 4,
    })
    alternatives = altSearch.books.filter((b) => b.bookUuid !== book.bookUuid).slice(0, 3)
  }
  return { book, alternatives }
}

export async function getRackBooks(
  supabase: SupabaseClient,
  rackCodeInput: string,
): Promise<{
  rack: { rackCode: string; label: string; floorCode: string; shelfCount: number } | null
  books: GroundedBookRecord[]
}> {
  const normalized = cleanFilterValue(rackCodeInput, 10).toUpperCase()
  if (!/^[A-Z]\d{1,2}$/.test(normalized)) {
    return { rack: null, books: [] }
  }

  const { data: rackRow } = await supabase
    .from('racks')
    .select('id, rack_code, label, floor_code, shelf_count')
    .eq('rack_code', normalized)
    .maybeSingle()

  if (!rackRow) return { rack: null, books: [] }

  const { data: copyRows } = await supabase
    .from('book_copies')
    .select('book_id')
    .eq('rack_id', rackRow.id)
    .eq('status', 'available')
    .limit(20)

  const uniqueBookIds = Array.from(new Set((copyRows ?? []).map((c) => String(c.book_id)))).slice(
    0,
    6,
  )
  if (uniqueBookIds.length === 0) {
    return {
      rack: {
        rackCode: String(rackRow.rack_code),
        label: String(rackRow.label),
        floorCode: String(rackRow.floor_code),
        shelfCount: Number(rackRow.shelf_count),
      },
      books: [],
    }
  }

  const { data: bookRows } = await supabase
    .from('books')
    .select(
      'id, legacy_code, title, author_display, description, subject, category, difficulty, topics, edition, isbn, call_number',
    )
    .in('id', uniqueBookIds)
    .is('archived_at', null)

  const hydrated = await hydrateBooksWithAvailability(
    supabase,
    (bookRows ?? []) as Array<Record<string, unknown>>,
  )

  return {
    rack: {
      rackCode: String(rackRow.rack_code),
      label: String(rackRow.label),
      floorCode: String(rackRow.floor_code),
      shelfCount: Number(rackRow.shelf_count),
    },
    books: hydrated,
  }
}

export async function getPersonalizedRecommendations(
  supabase: SupabaseClient,
  limit = 5,
): Promise<Array<GroundedBookRecord & { reason: string }>> {
  const clampedLimit = Math.min(Math.max(Number(limit), 1), 8)
  const { data: recRows, error } = await supabase.rpc('recommend_books_for_student', {
    p_limit: clampedLimit,
  })
  if (error || !Array.isArray(recRows) || recRows.length === 0) {
    return []
  }

  const uuids = recRows.map((r: { book_id: string }) => String(r.book_id))
  const reasonByUuid = new Map<string, string>()
  for (const r of recRows as Array<{ book_id: string; reason?: string }>) {
    reasonByUuid.set(String(r.book_id), r.reason ?? 'Recommended from your academic profile')
  }

  const { data: bookRows } = await supabase
    .from('books')
    .select(
      'id, legacy_code, title, author_display, description, subject, category, difficulty, topics, edition, isbn, call_number',
    )
    .in('id', uuids)
    .is('archived_at', null)

  const hydrated = await hydrateBooksWithAvailability(
    supabase,
    (bookRows ?? []) as Array<Record<string, unknown>>,
  )
  const hydratedMap = new Map(hydrated.map((b) => [b.bookUuid, b]))
  return uuids
    .map((id) => hydratedMap.get(id))
    .filter((b): b is GroundedBookRecord => Boolean(b))
    .map((book) => ({
      ...book,
      reason: reasonByUuid.get(book.bookUuid) ?? 'Personalized library catalog match',
    }))
}

export async function getLibraryRules(supabase: SupabaseClient): Promise<LibraryRulesRecord> {
  const { data } = await supabase
    .from('library_settings')
    .select(
      'library_name, opening_hours, default_loan_days, max_borrow_limit, max_reservations_limit',
    )
    .eq('id', 1)
    .maybeSingle()

  return {
    libraryName: data?.library_name ?? 'IntelliShelf Central Academic Library',
    openingHours: data?.opening_hours ?? 'Mon-Sat · 08:00 AM - 09:00 PM',
    defaultLoanDays: Number(data?.default_loan_days ?? 14),
    maxBorrowLimit: Number(data?.max_borrow_limit ?? 4),
    maxReservationsLimit: Number(data?.max_reservations_limit ?? 3),
  }
}

export async function resolveBookRecordsByKeysOrUuids(
  supabase: SupabaseClient,
  keysOrUuids: string[],
): Promise<GroundedBookRecord[]> {
  const cleanIds = keysOrUuids
    .map((k) => cleanFilterValue(k, 64))
    .filter(Boolean)
    .slice(0, 6)
  if (cleanIds.length === 0) return []
  const uuids = cleanIds.filter(isUuid)
  const legacy = cleanIds.filter((k) => !isUuid(k))

  const queries: Array<PromiseLike<{ data: Array<Record<string, unknown>> | null }>> = []
  if (uuids.length > 0) {
    queries.push(
      supabase
        .from('books')
        .select(
          'id, legacy_code, title, author_display, description, subject, category, difficulty, topics, edition, isbn, call_number',
        )
        .in('id', uuids)
        .is('archived_at', null),
    )
  }
  if (legacy.length > 0) {
    queries.push(
      supabase
        .from('books')
        .select(
          'id, legacy_code, title, author_display, description, subject, category, difficulty, topics, edition, isbn, call_number',
        )
        .in('legacy_code', legacy)
        .is('archived_at', null),
    )
  }

  const results = await Promise.all(queries)
  const merged = new Map<string, Record<string, unknown>>()
  for (const res of results) {
    for (const row of res.data ?? []) {
      merged.set(String(row.id), row)
    }
  }
  return hydrateBooksWithAvailability(supabase, Array.from(merged.values()))
}

/**
 * Handles private authenticated student borrowing, due-date, and reservation queries
 * deterministically inside Supabase under RLS — zero PII/loan details leave to external AI.
 */
export async function buildDeterministicPrivateAccountReply(
  supabase: SupabaseClient,
  userId: string,
  userMessage: string,
): Promise<{
  reply: string
  books: GroundedBookRecord[]
  bookReasons: Record<string, string>
} | null> {
  const lower = userMessage.toLowerCase()
  const isTeluguHint =
    /[\u0c00-\u0c7f]/.test(userMessage) || /\b(naa|nenu|eppudu|cheppu|unnaya)\b/i.test(lower)
  const wantsLoans =
    /\b(my|i)\b.*\b(borrow|borrowed|loan|loans|return|due|books)\b/i.test(lower) ||
    /\bwhen should i return\b/i.test(lower) ||
    /\bwhat books have i borrowed\b/i.test(lower)
  const wantsReservations = /\b(my|i)\b.*\b(reserv|pickup|hold|waitlist)\b/i.test(lower)

  if (!wantsLoans && !wantsReservations) {
    return null
  }

  const [{ data: loanRows }, { data: resRows }, rules] = await Promise.all([
    supabase
      .from('loans')
      .select('id, book_id, book_copy_id, borrowed_at, due_at, status, reading_progress')
      .eq('student_id', userId)
      .is('returned_at', null)
      .order('due_at', { ascending: true }),
    supabase
      .from('reservations')
      .select('id, book_id, rack_code, shelf_number, status, expires_at')
      .eq('student_id', userId)
      .in('status', ['pending', 'approved', 'ready'])
      .order('created_at', { ascending: false }),
    getLibraryRules(supabase),
  ])

  const activeLoans = loanRows ?? []
  const activeRes = resRows ?? []
  const allBookUuids = Array.from(
    new Set([
      ...activeLoans.map((l) => String(l.book_id)),
      ...activeRes.map((r) => String(r.book_id)),
    ]),
  )
  const hydrated = await resolveBookRecordsByKeysOrUuids(supabase, allBookUuids)
  const bookByUuid = new Map(hydrated.map((b) => [b.bookUuid, b]))
  const bookReasons: Record<string, string> = {}
  const lines: string[] = []

  if (wantsLoans || activeLoans.length > 0) {
    if (activeLoans.length === 0) {
      lines.push(
        isTeluguHint
          ? `Currently మీ account లో active borrowed books ఏవీ లేవు (Limit: ${rules.maxBorrowLimit} books, ${rules.defaultLoanDays} days loan period).`
          : `You currently have **0 active borrowed books** under your account (standard limit: up to **${rules.maxBorrowLimit} books** for **${rules.defaultLoanDays} days**).`,
      )
    } else {
      lines.push(
        isTeluguHint
          ? `మీ account లో ప్రస్తుతం **${activeLoans.length} borrowed book(s)** ఉన్నాయి (Verified via Supabase RLS):`
          : `You currently have **${activeLoans.length} active borrowed ${activeLoans.length === 1 ? 'book' : 'books'}** verified from your library account:`,
      )
      for (const loan of activeLoans) {
        const b = bookByUuid.get(String(loan.book_id))
        const dueDate = String(loan.due_at).slice(0, 10)
        const statusTag = String(loan.status) === 'overdue' ? 'OVERDUE' : 'Active Loan'
        if (b) {
          lines.push(
            `- **${b.title}** (${b.author}) — Due **${dueDate}** · ${statusTag} · Progress ${loan.reading_progress ?? 0}%`,
          )
          bookReasons[b.bookKey] = `Due ${dueDate} (${statusTag})`
        }
      }
    }
  }

  if (wantsReservations || (activeRes.length > 0 && !wantsLoans)) {
    if (activeRes.length === 0) {
      lines.push(
        `You have **0 active reservations** right now (up to **${rules.maxReservationsLimit}** simultaneous reservations allowed).`,
      )
    } else {
      lines.push(`**Active Reservations (${activeRes.length}):**`)
      for (const r of activeRes) {
        const b = bookByUuid.get(String(r.book_id))
        const expires = String(r.expires_at).slice(0, 10)
        if (b) {
          const loc = r.rack_code
            ? `Rack ${r.rack_code} · Shelf ${r.shelf_number ?? 1}`
            : 'Issue Counter'
          lines.push(
            `- **${b.title}** — Status: **${r.status}** · Pickup: ${loc} · Expires ${expires}`,
          )
          bookReasons[b.bookKey] = `Reservation ${r.status} (expires ${expires})`
        }
      }
    }
  }

  lines.push(
    `_Privacy note: Personal loan and reservation records are answered directly from IntelliShelf PostgreSQL RLS without sending your student account details to external AI services._`,
  )

  return {
    reply: lines.join('\n'),
    books: hydrated,
    bookReasons,
  }
}
