import fs from 'node:fs'
import path from 'node:path'

// Controlled-concurrency batch resolver for authentic Open Library / Google Books covers.
// Strictly verifies title + author alignment, image MIME type, and non-placeholder dimensions.

const BOOKS_TS_PATH = path.resolve('src/data/books.ts')
const OUT_JSON_PATH = path.resolve('src/data/resolvedCovers.json')
const OUT_MIGRATION_PATH = path.resolve(
  'supabase/migrations/202612100002_complete_verified_book_covers.sql',
)

// Verified catalog ISBN / cover overrides where Open Library's top search match returned a
// scanned interior page (e.g. book-027) or upstream catalog typo (e.g. book-035 "progamming").
const VERIFIED_EDITION_HINTS = {
  'book-023': { isbn: '9781927356388' },
  'book-027': {
    coverUrl: 'https://covers.openlibrary.org/b/id/10617856-M.jpg?default=false',
    isbn: '9781292023946',
    source: 'openlibrary-id',
  },
  'book-035': {
    coverUrl: 'https://covers.openlibrary.org/b/id/6463752-M.jpg?default=false',
    isbn: '9781593272203',
    source: 'openlibrary-id',
  },
  'book-049': {
    coverUrl: 'https://covers.openlibrary.org/b/isbn/9780134610993-M.jpg?default=false',
    isbn: '9780134610993',
    source: 'openlibrary-isbn',
  },
}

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

function parseImageDimensions(buf) {
  if (buf.length < 24) return null
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) }
  }
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) {
    return { w: buf.readUInt16LE(6), h: buf.readUInt16LE(8) }
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) break
      const marker = buf[i + 1]
      const len = buf.readUInt16BE(i + 2)
      if (
        marker >= 0xc0 &&
        marker <= 0xcf &&
        marker !== 0xc4 &&
        marker !== 0xc8 &&
        marker !== 0xcc
      ) {
        return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) }
      }
      i += 2 + len
    }
  }
  return null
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
    const buf = Buffer.from(await res.arrayBuffer())
    if (buf.byteLength <= 3500) return false
    const dims = parseImageDimensions(buf)
    if (dims && (dims.w < 70 || dims.h < 90)) return false
    return true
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

      const candidateIsbns = (doc.isbn ?? [])
        .filter((code) => /^\d{13}$/.test(code) || /^\d{9}[\dX]$/.test(code))
        .slice(0, 6)
      const chosenIsbn =
        candidateIsbns.find((code) => /^\d{13}$/.test(code)) ?? candidateIsbns[0] ?? null

      if (doc.cover_i) {
        const candidate = `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg?default=false`
        if (await verifyCoverImageUrl(candidate)) {
          return { coverUrl: candidate, isbn: chosenIsbn, source: 'openlibrary-id' }
        }
      }
      for (const isbnCandidate of candidateIsbns) {
        const candidate = `https://covers.openlibrary.org/b/isbn/${isbnCandidate}-M.jpg?default=false`
        if (await verifyCoverImageUrl(candidate)) {
          return { coverUrl: candidate, isbn: isbnCandidate, source: 'openlibrary-isbn' }
        }
      }
    }
  }
  return null
}

async function resolveFromAppleBooks(book) {
  const mainTitle = book.title.split(':')[0].trim()
  const firstAuthor = book.author.split(',')[0].split('&')[0].trim()
  const lastName = firstAuthor.split(/\s+/).pop() ?? firstAuthor
  const q = `${mainTitle} ${lastName}`
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=ebook&limit=6`
  const data = await fetchJson(url)
  for (const item of data?.results ?? []) {
    if (!titleMatches(book.title, item.trackName)) continue
    if (!authorMatches(book.author, [item.artistName ?? ''])) continue
    const artwork = item.artworkUrl100?.replace('100x100bb', '400x400bb')
    if (!artwork) continue
    const isbnMatch = artwork.match(/\/(978\d{10})[_.]/)
    if (await verifyCoverImageUrl(artwork)) {
      return {
        coverUrl: artwork,
        isbn: isbnMatch ? isbnMatch[1] : null,
        source: 'apple-books',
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
  const hint = VERIFIED_EDITION_HINTS[book.legacyCode]
  if (hint?.coverUrl && (await verifyCoverImageUrl(hint.coverUrl))) {
    return { ...book, ...hint }
  }
  const ol = await resolveFromOpenLibrary(book)
  if (ol) return { ...book, ...ol }
  const apple = await resolveFromAppleBooks(book)
  if (apple) return { ...book, ...apple }
  const gb = await resolveFromGoogleBooks(book)
  if (gb) return { ...book, ...gb }
  if (hint?.isbn) {
    const gbDirect = `https://books.google.com/books/content?vid=isbn:${hint.isbn}&printsec=frontcover&img=1&zoom=1`
    if (await verifyCoverImageUrl(gbDirect)) {
      return { ...book, coverUrl: gbDirect, isbn: hint.isbn, source: 'google-books-isbn' }
    }
  }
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

  const resolved = await runPool(books, 6, async (book) => {
    const hint = VERIFIED_EDITION_HINTS[book.legacyCode]
    const cached = existing[book.legacyCode]
    if (cached?.coverUrl && (!hint?.coverUrl || cached.coverUrl === hint.coverUrl)) {
      return { ...book, ...cached }
    }
    const res = await resolveBook(book)
    return res
  })

  const mapOut = {}
  const resolvedList = []
  const unresolvedList = []
  const changedOrNew = []

  for (const r of resolved) {
    if (r.coverUrl) {
      resolvedList.push(r)
      mapOut[r.legacyCode] = {
        coverUrl: r.coverUrl,
        isbn: r.isbn ?? undefined,
        source: r.source,
      }
      const prev = existing[r.legacyCode]
      if (!prev?.coverUrl || prev.coverUrl !== r.coverUrl) {
        changedOrNew.push(r)
      }
    } else {
      unresolvedList.push(`${r.legacyCode}: ${r.title} (${r.author})`)
    }
  }

  fs.writeFileSync(OUT_JSON_PATH, JSON.stringify(mapOut, null, 2) + '\n', 'utf8')

  const sqlLines = [
    '-- IntelliShelf Complete Verified Book Covers & ISBN Resolution (Idempotent Update)',
    '-- Updates newly resolved covers and replaces verified scanned interior-page covers.',
    '',
  ]
  for (const r of changedOrNew) {
    sqlLines.push(
      `update public.books set cover_url = ${sqlString(r.coverUrl)}, isbn = coalesce(${sqlString(r.isbn)}, isbn) where legacy_code = ${sqlString(r.legacyCode)};`,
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
