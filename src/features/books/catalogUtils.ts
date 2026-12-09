import type {
  Book,
  BookCopy,
  BookDifficulty,
  LibraryLayout,
  Rack,
  Student,
  SubjectCategory,
} from '@/types/library'

export interface BookAvailabilitySummary {
  bookId: string
  totalCopies: number
  availableCopies: number
  borrowedCopies: number
  reservedCopies: number
  maintenanceCopies: number
  missingCopies: number
  primaryCopy: BookCopy | null
  primaryRack: Rack | null
}

/**
 * Computes live copy status breakdown and primary shelf location for a book.
 */
export function getBookAvailability(
  bookId: string,
  copies: BookCopy[],
  layout: LibraryLayout,
): BookAvailabilitySummary {
  const bookCopies = copies.filter((copy) => copy.bookId === bookId)
  const availableCopies = bookCopies.filter((c) => c.status === 'available').length
  const borrowedCopies = bookCopies.filter((c) => c.status === 'borrowed').length
  const reservedCopies = bookCopies.filter((c) => c.status === 'reserved').length
  const maintenanceCopies = bookCopies.filter((c) => c.status === 'maintenance').length
  const missingCopies = bookCopies.filter((c) => c.status === 'missing').length

  const primaryCopy =
    bookCopies.find((c) => c.status === 'available' && c.rackId !== null) ??
    bookCopies.find((c) => c.rackId !== null) ??
    bookCopies[0] ??
    null

  const primaryRack = primaryCopy?.rackId
    ? (layout.racks.find((r) => r.id === primaryCopy.rackId) ?? null)
    : null

  return {
    bookId,
    totalCopies: bookCopies.length,
    availableCopies,
    borrowedCopies,
    reservedCopies,
    maintenanceCopies,
    missingCopies,
    primaryCopy,
    primaryRack,
  }
}

export interface BookFilterCriteria {
  query?: string
  category?: string
  subject?: SubjectCategory | 'All'
  difficulty?: BookDifficulty | 'All'
  availability?: 'all' | 'available' | 'unavailable'
  floorId?: string | 'All'
  sortBy?: 'relevance' | 'title-asc' | 'title-desc' | 'availability'
}

/**
 * Searches and filters the demonstration book catalog using title, author, subject, ISBN, and keywords.
 */
export function filterAndSortBooks(
  books: Book[],
  copies: BookCopy[],
  layout: LibraryLayout,
  criteria: BookFilterCriteria,
): Book[] {
  const normalizedQuery = (criteria.query ?? '').trim().toLowerCase()

  const filtered = books.filter((book) => {
    if (normalizedQuery) {
      const haystack = [
        book.title,
        book.author,
        book.subject,
        book.category,
        book.isbn ?? '',
        book.callNumber,
        ...book.topics,
      ]
        .join(' ')
        .toLowerCase()
      if (!haystack.includes(normalizedQuery)) {
        return false
      }
    }

    if (criteria.category && criteria.category !== 'All' && book.category !== criteria.category) {
      return false
    }

    if (criteria.subject && criteria.subject !== 'All' && book.subject !== criteria.subject) {
      return false
    }

    if (
      criteria.difficulty &&
      criteria.difficulty !== 'All' &&
      book.difficulty !== criteria.difficulty
    ) {
      return false
    }

    const summary = getBookAvailability(book.id, copies, layout)

    if (criteria.availability === 'available' && summary.availableCopies === 0) {
      return false
    }
    if (criteria.availability === 'unavailable' && summary.availableCopies > 0) {
      return false
    }

    if (criteria.floorId && criteria.floorId !== 'All') {
      const hasFloorCopy = copies.some(
        (c) => c.bookId === book.id && c.floorId === criteria.floorId,
      )
      if (!hasFloorCopy) {
        return false
      }
    }

    return true
  })

  const sorted = [...filtered]
  switch (criteria.sortBy) {
    case 'title-asc':
      sorted.sort((a, b) => a.title.localeCompare(b.title))
      break
    case 'title-desc':
      sorted.sort((a, b) => b.title.localeCompare(a.title))
      break
    case 'availability':
      sorted.sort((a, b) => {
        const avA = getBookAvailability(a.id, copies, layout).availableCopies
        const avB = getBookAvailability(b.id, copies, layout).availableCopies
        return avB - avA
      })
      break
    default:
      if (normalizedQuery) {
        sorted.sort((a, b) => {
          const aTitle = a.title.toLowerCase().includes(normalizedQuery) ? 1 : 0
          const bTitle = b.title.toLowerCase().includes(normalizedQuery) ? 1 : 0
          return bTitle - aTitle
        })
      }
      break
  }

  return sorted
}

export interface BookRecommendationItem {
  book: Book
  score: number
  reasons: string[]
  availability: BookAvailabilitySummary
}

/**
 * Rule-based content recommendation engine scoring books by student interests, difficulty,
 * saved books, reading history, topic overlap, and copy availability.
 */
export function buildContentRecommendations(params: {
  books: Book[]
  copies: BookCopy[]
  layout: LibraryLayout
  student: Student
  favoriteIds: string[]
  recentlyViewedIds: string[]
  excludeBookIds?: string[]
  limit?: number
}): BookRecommendationItem[] {
  const {
    books,
    copies,
    layout,
    student,
    favoriteIds,
    recentlyViewedIds,
    excludeBookIds = [],
    limit = 12,
  } = params

  const favoriteBooks = books.filter((b) => favoriteIds.includes(b.id))
  const favoriteSubjects = new Set(favoriteBooks.map((b) => b.subject))
  const favoriteTopics = new Set(favoriteBooks.flatMap((b) => b.topics))
  const recentSet = new Set(recentlyViewedIds)
  const excludeSet = new Set(excludeBookIds)

  const scored: BookRecommendationItem[] = []

  for (const book of books) {
    if (excludeSet.has(book.id)) continue
    const availability = getBookAvailability(book.id, copies, layout)
    let score = 0
    const reasons: string[] = []

    const interests = student?.interests ?? []
    const preferredDifficulty = student?.preferredDifficulty ?? 'Intermediate'

    if (interests.includes(book.subject)) {
      score += 35
      reasons.push(`Matches your interest in ${book.subject}`)
    }
    if (book.difficulty === preferredDifficulty) {
      score += 20
      reasons.push(`Fits your ${preferredDifficulty.toLowerCase()} reading preference`)
    }
    if (favoriteSubjects.has(book.subject) && !favoriteIds.includes(book.id)) {
      score += 18
      reasons.push(`Similar subject to your saved books`)
    }
    const sharedTopics = book.topics.filter((t) => favoriteTopics.has(t))
    if (sharedTopics.length > 0 && !favoriteIds.includes(book.id)) {
      score += sharedTopics.length * 8
      reasons.push(`Related topic: ${sharedTopics[0]}`)
    }
    if (availability.availableCopies > 0) {
      score += 12
      if (reasons.length === 0) {
        reasons.push(`Currently available (${availability.availableCopies} copies on shelf)`)
      }
    }
    if (recentSet.has(book.id)) {
      score += 5
    }

    if (reasons.length === 0) {
      reasons.push(`Core ${book.subject} collection pick`)
    }

    scored.push({ book, score, reasons, availability })
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, limit)
}

/**
 * Finds similar or available alternative books for a given target book.
 */
export function getSimilarBooks(
  target: Book,
  books: Book[],
  copies: BookCopy[],
  layout: LibraryLayout,
  limit = 4,
): Book[] {
  const targetTopics = new Set(target.topics)
  return books
    .filter((b) => b.id !== target.id)
    .map((candidate) => {
      let score = 0
      if (candidate.subject === target.subject) score += 30
      if (candidate.difficulty === target.difficulty) score += 10
      for (const topic of candidate.topics) {
        if (targetTopics.has(topic)) score += 12
      }
      const avail = getBookAvailability(candidate.id, copies, layout).availableCopies
      if (avail > 0) score += 8
      return { candidate, score }
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.candidate)
}
