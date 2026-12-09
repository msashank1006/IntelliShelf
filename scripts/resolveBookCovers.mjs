import fs from 'node:fs'
import path from 'node:path'

// Controlled-concurrency batch resolver for authentic Open Library / Google Books covers.
// Strictly verifies title + author alignment, image MIME type, and non-placeholder dimensions.

const BOOKS_TS_PATH = path.resolve('src/data/books.ts')
const OUT_JSON_PATH = path.resolve('src/data/resolvedCovers.json')
const OUT_MIGRATION_PATH = path.resolve(
  'supabase/migrations/202612100001_populate_verified_book_covers.sql',
)

function parseBookSeeds(source) {
  const start = source.indexOf('const BOOK_SEEDS: BookSeed[] = [')
  const end = source.indexOf('export const ALL_SUBJECTS', start)
  const block = source.slice(start, end)

  const books = []
  const itemRegex = /\{\s*title:\s*'((?:\\'|[^'])+)'[\s\S]*?author:\s*'((?:\\'|[^'])+)'[\s\S]*?\}/g
  let match
  let idx = 0
  while ((match = itemRegex.exec(block)) !== null) {
    idx += 1
    books.push({
      legacyCode: `book-${String(idx).padStart(3, '0')}`,
      title: match[1].replace(/\\'/g, "'"),
      author: match[2].replace(/\\'/g, "'"),
    })
  }
  return books
}

function foldAscii(str) {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function normalizeWords(str) {
  return foldAscii(str)
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(
      (w) =>
        w.length >= 3 && !['the', 'and', 'for', 'with', 'from', 'edition', 'volume'].includes(w),
    )
}

function titleMatches(queryTitle, candidateTitle) {
  if (!candidateTitle) return false
  const mainQuery = queryTitle.split(':')[0]
  const qWords = normalizeWords(mainQuery)
  const cFold = foldAscii(candidateTitle)
  if (qWords.length === 0) return false
  const hits = qWords.filter((w) => cFold.includes(w)).length
  return hits >= Math.min(2, qWords.length) || hits / qWords.length >= 0.6
}

function authorMatches(queryAuthor, candidateAuthors) {
  if (!candidateAuthors || candidateAuthors.length === 0) return false
  const aWords = normalizeWords(queryAuthor)
  const joined = foldAscii(candidateAuthors.join(' '))
  return aWords.some((w) => w.length >= 4 && joined.includes(w))
}

async function fetchJson(url, timeoutMs = 9000) {
  const controller = new AbortController()
  const t = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'IntelliShelfAcademicLibrary/1.0' },
      signal: controller.signal,
    })
    clearTimeout(t)
    if (!res.ok) return null
    return await res.json()
  } catch {
    clearTimeout(t)
    return null
  }
}

async function verifyCoverImageUrl(url, timeoutMs = 8000) {
  const controller = new AbortController()
  const t = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { 'User-Agent': 'IntelliShelfAcademicLibrary/1.0' },
      signal: controller.signal,
    })
    clearTimeout(t)
    if (!res.ok) return false
    const ct = res.headers.get('content-type') ?? ''
    if (!ct.startsWith('image/')) return false
    const buf = await res.arrayBuffer()
    // Open Library returns a 43-byte 1x1 transparent pixel or < 1KB error image when missing
    return buf.byteLength > 3500
  } catch {
    clearTimeout(t)
    return false
  }
}

async function resolveFromOpenLibrary(book) {
  const mainTitle = book.title.split(':')[0].trim()
  const authorParts = foldAscii(book.author.split(',')[0].split('&')[0].trim()).split(/\s+/)
  const lastName = authorParts[authorParts.length - 1] ?? ''
  const queries = [
    `https://openlibrary.org/search.json?title=${encodeURIComponent(mainTitle)}&author=${encodeURIComponent(lastName)}&fields=title,author_name,isbn,cover_i&limit=8`,
    `https://openlibrary.org/search.json?q=${encodeURIComponent(`${mainTitle} ${lastName}`)}&fields=title,author_name,isbn,cover_i&limit=8`,
  ]
  for (const url of queries) {
    const data = await fetchJson(url)
    const docs = data?.docs ?? []

    for (const doc of docs) {
      if (!titleMatches(book.title, doc.title)) continue
      if (!authorMatches(book.author, doc.author_name)) continue

      const isbn13 = (doc.isbn ?? []).find((code) => /^\d{13}$/.test(code))
      const isbn10 = (doc.isbn ?? []).find((code) => /^\d{9}[\dX]$/.test(code))
      const chosenIsbn = isbn13 ?? isbn10 ?? null

      if (doc.cover_i) {
        const candidate = `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg?default=false`
        if (await verifyCoverImageUrl(candidate)) {
          return { coverUrl: candidate, isbn: chosenIsbn, source: 'openlibrary-id' }
        }
      }
      if (chosenIsbn) {
        const candidate = `https://covers.openlibrary.org/b/isbn/${chosenIsbn}-M.jpg?default=false`
        if (await verifyCoverImageUrl(candidate)) {
          return { coverUrl: candidate, isbn: chosenIsbn, source: 'openlibrary-isbn' }
        }
      }
    }
  }
  return null
}

async function resolveFromGoogleBooks(book) {
  const mainTitle = book.title.split(':')[0].trim()
  const firstAuthor = book.author.split(',')[0].split('&')[0].trim()
  const lastName = firstAuthor.split(/\s+/).pop() ?? firstAuthor
  const q = `${mainTitle} ${lastName}`
  const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=6`
  const data = await fetchJson(url)
  const items = data?.items ?? []

  for (const item of items) {
    const info = item.volumeInfo
    if (!info) continue
    if (!titleMatches(book.title, info.title)) continue
    if (!authorMatches(book.author, info.authors)) continue

    const thumb = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail
    if (!thumb) continue
    const httpsThumb = thumb.replace(/^http:\/\//i, 'https://')

    const identifiers = info.industryIdentifiers ?? []
    const isbn13 = identifiers.find((i) => i.type === 'ISBN_13')?.identifier
    const isbn10 = identifiers.find((i) => i.type === 'ISBN_10')?.identifier

    if (await verifyCoverImageUrl(httpsThumb)) {
      return {
        coverUrl: httpsThumb,
        isbn: isbn13 ?? isbn10 ?? null,
        source: 'google-books',
      }
    }
  }
  return null
}

async function resolveBook(book) {
  const ol = await resolveFromOpenLibrary(book)
  if (ol) return { ...book, ...ol }
  const gb = await resolveFromGoogleBooks(book)
  if (gb) return { ...book, ...gb }
  return { ...book, coverUrl: null, isbn: null, source: 'unresolved' }
}

async function runPool(items, concurrency, fn) {
  const results = new Array(items.length)
  let nextIdx = 0
  const workers = Array.from({ length: concurrency }, async () => {
    while (nextIdx < items.length) {
      const idx = nextIdx++
      results[idx] = await fn(items[idx], idx)
    }
  })
  await Promise.all(workers)
  return results
}

function sqlString(val) {
  return val === null || val === undefined ? 'null' : `'${String(val).replace(/'/g, "''")}'`
}

async function main() {
  const source = fs.readFileSync(BOOKS_TS_PATH, 'utf8')
  const books = parseBookSeeds(source)
  console.log(`Parsed ${books.length} catalog titles. Resolving authentic covers...`)

  const existing = fs.existsSync(OUT_JSON_PATH)
    ? JSON.parse(fs.readFileSync(OUT_JSON_PATH, 'utf8'))
    : {}

  const resolved = await runPool(books, 5, async (book) => {
    const cached = existing[book.legacyCode]
    if (cached?.coverUrl) {
      return { ...book, ...cached }
    }
    const res = await resolveBook(book)
    return res
  })

  const mapOut = {}
  const resolvedList = []
  const unresolvedList = []

  for (const r of resolved) {
    if (r.coverUrl) {
      resolvedList.push(r)
      mapOut[r.legacyCode] = {
        coverUrl: r.coverUrl,
        isbn: r.isbn ?? undefined,
        source: r.source,
      }
    } else {
      unresolvedList.push(`${r.legacyCode}: ${r.title} (${r.author})`)
    }
  }

  fs.writeFileSync(OUT_JSON_PATH, JSON.stringify(mapOut, null, 2) + '\n', 'utf8')

  const sqlLines = [
    '-- IntelliShelf Verified Book Covers & ISBN Resolution (Idempotent Update)',
    '-- Preserves all existing inventory copies, loans, and reservations.',
    '',
  ]
  for (const r of resolvedList) {
    sqlLines.push(
      `update public.books set cover_url = ${sqlString(r.coverUrl)}, isbn = coalesce(isbn, ${sqlString(r.isbn)}) where legacy_code = ${sqlString(r.legacyCode)} and (cover_url is null or cover_url = '');`,
    )
  }
  fs.writeFileSync(OUT_MIGRATION_PATH, sqlLines.join('\n') + '\n', 'utf8')

  console.log(`\nCOVER RESOLUTION SUMMARY: ${resolvedList.length}/${books.length} resolved`)
  if (unresolvedList.length > 0) {
    console.log('Unresolved titles:', unresolvedList.join('\n'))
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
