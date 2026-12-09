import { filterAndSortBooks, getBookAvailability } from '@/features/books/catalogUtils'
import { ALL_SUBJECTS } from '@/data/books'
import type { AssistantMessage, Book, BookCopy, LibraryLayout } from '@/types/library'

export interface LocalAssistantContext {
  books: Book[]
  copies: BookCopy[]
  layout: LibraryLayout
}

/**
 * Local catalog-grounded demonstration assistant until Gemini server-side integration is added.
 */
export function generateLocalAssistantReply(
  prompt: string,
  context: LocalAssistantContext,
): AssistantMessage {
  const query = prompt.trim()
  const lower = query.toLowerCase()
  const { books, copies, layout } = context

  // Check for rack-specific lookup (e.g., "Rack C3", "Rack A1")
  const rackMatch = lower.match(/\brack\s+([a-c][1-4])\b/i)
  if (rackMatch) {
    const code = rackMatch[1].toUpperCase()
    const rack = layout.racks.find((r) => r.code.toUpperCase() === code)
    if (rack) {
      const floor = layout.floors.find((f) => f.id === rack.floorId)
      const rackCopies = copies.filter((c) => c.rackId === rack.id && c.status === 'available')
      const sampleBookIds = Array.from(new Set(rackCopies.map((c) => c.bookId))).slice(0, 3)
      return {
        id: `ast-${Date.now()}`,
        role: 'assistant',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        content: `Rack ${rack.code} (${rack.label}) is located on ${floor?.name ?? rack.floorId} near coordinates (${rack.x}m, ${rack.z}m). It currently holds ${rackCopies.length} available demonstration copies across ${rack.shelfCount} shelves. Use 3D Navigation from any book below to walk directly to ${rack.code}.`,
        recommendedBookIds: sampleBookIds,
        suggestedRouteBookId: sampleBookIds[0],
        isDemoNotice: true,
      }
    }
  }

  // Check for floor-specific query (ground / first / second floor)
  const floorFilter =
    lower.includes('first floor') || lower.includes('floor 2')
      ? 'floor-2'
      : lower.includes('second floor') || lower.includes('floor 3')
        ? 'floor-3'
        : lower.includes('ground floor') || lower.includes('floor 1')
          ? 'floor-1'
          : null

  if (floorFilter) {
    const floor = layout.floors.find((f) => f.id === floorFilter)
    const floorBooks = filterAndSortBooks(books, copies, layout, {
      floorId: floorFilter,
      availability: 'available',
      sortBy: 'availability',
    }).slice(0, 4)

    return {
      id: `ast-${Date.now()}`,
      role: 'assistant',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      content: `On ${floor?.name ?? floorFilter}, here are ${floorBooks.length} available titles from the demonstration catalog. Select any book to inspect its rack and shelf or open 3D Navigation.`,
      recommendedBookIds: floorBooks.map((b) => b.id),
      suggestedRouteBookId: floorBooks[0]?.id,
      isDemoNotice: true,
    }
  }

  // Check for exact or partial book title match
  const matchedByTitle = books.filter((b) => lower.includes(b.title.toLowerCase()))
  if (matchedByTitle.length > 0) {
    const book = matchedByTitle[0]
    const avail = getBookAvailability(book.id, copies, layout)
    const floor = avail.primaryRack
      ? layout.floors.find((f) => f.id === avail.primaryRack?.floorId)
      : null

    if (avail.availableCopies > 0 && avail.primaryCopy && avail.primaryRack) {
      return {
        id: `ast-${Date.now()}`,
        role: 'assistant',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        content: `"${book.title}" by ${book.author} has ${avail.availableCopies} available demonstration ${avail.availableCopies === 1 ? 'copy' : 'copies'}. Copy ${avail.primaryCopy.accessionNumber} is located on ${floor?.shortName ?? avail.primaryRack.floorId}, Rack ${avail.primaryRack.code}, Shelf ${avail.primaryCopy.shelfNumber}.`,
        recommendedBookIds: [book.id],
        suggestedRouteBookId: book.id,
        isDemoNotice: true,
      }
    }

    const alternatives = filterAndSortBooks(books, copies, layout, {
      subject: book.subject,
      availability: 'available',
    })
      .filter((b) => b.id !== book.id)
      .slice(0, 3)

    return {
      id: `ast-${Date.now()}`,
      role: 'assistant',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      content: `"${book.title}" currently has 0 available demonstration copies (${avail.borrowedCopies} borrowed, ${avail.reservedCopies} reserved). Here are available ${book.subject} alternatives in the catalog:`,
      recommendedBookIds: alternatives.map((b) => b.id),
      suggestedRouteBookId: alternatives[0]?.id,
      isDemoNotice: true,
    }
  }

  // Check difficulty + subject keywords
  const difficulty = lower.includes('beginner')
    ? 'Beginner'
    : lower.includes('advanced')
      ? 'Advanced'
      : lower.includes('intermediate')
        ? 'Intermediate'
        : ('All' as const)

  const matchedSubject = ALL_SUBJECTS.find((subject) => {
    const s = subject.toLowerCase()
    if (lower.includes(s)) return true
    if (s === 'dbms' && (lower.includes('database') || lower.includes('sql'))) return true
    if (s === 'artificial intelligence' && /\bai\b/.test(lower)) return true
    if (s === 'machine learning' && /\bml\b/.test(lower)) return true
    if (s === 'data structures' && /\bdsa\b/.test(lower)) return true
    return false
  })

  const wantAvailableOnly = lower.includes('available') || lower.includes('alternative')
  const keywordTokens = lower
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(
      (token) =>
        token.length > 2 &&
        ![
          'where',
          'find',
          'show',
          'book',
          'books',
          'recommend',
          'suggest',
          'available',
          'which',
          'are',
          'for',
          'the',
          'with',
          'friendly',
          'beginner',
          'intermediate',
          'advanced',
          'alternatives',
          'alternative',
          'how',
          'can',
          'locate',
        ].includes(token),
    )

  let results = filterAndSortBooks(books, copies, layout, {
    subject: matchedSubject ?? 'All',
    difficulty,
    availability: wantAvailableOnly ? 'available' : 'all',
    sortBy: 'availability',
  })

  if (!matchedSubject && keywordTokens.length > 0) {
    const tokenMatched = results.filter((book) => {
      const text =
        `${book.title} ${book.author} ${book.subject} ${book.topics.join(' ')}`.toLowerCase()
      return keywordTokens.some((token) => text.includes(token))
    })
    if (tokenMatched.length > 0) {
      results = tokenMatched
    }
  }

  const topMatches = results.slice(0, 4)

  if (
    topMatches.length === 0 ||
    (!matchedSubject && keywordTokens.length === 0 && difficulty === 'All')
  ) {
    const fallbackPicks = filterAndSortBooks(books, copies, layout, {
      availability: 'available',
      sortBy: 'availability',
    }).slice(0, 3)

    return {
      id: `ast-${Date.now()}`,
      role: 'assistant',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      content:
        'I searched the local IntelliShelf demonstration catalog, but did not detect a specific title, subject, or rack code in your prompt. Try asking by subject (e.g., "beginner-friendly Java books", "available database books"), book title, or rack code (e.g., "Rack C3"). Here are 3 currently available titles:',
      recommendedBookIds: fallbackPicks.map((b) => b.id),
      suggestedRouteBookId: fallbackPicks[0]?.id,
      isDemoNotice: true,
    }
  }

  return {
    id: `ast-${Date.now()}`,
    role: 'assistant',
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    content: `Based on the local IntelliShelf demonstration dataset${matchedSubject ? ` (${matchedSubject})` : ''}${difficulty !== 'All' ? ` at ${difficulty} level` : ''}, here ${topMatches.length === 1 ? 'is 1 matching title' : `are ${topMatches.length} matching titles`} with live demonstration shelf availability:`,
    recommendedBookIds: topMatches.map((b) => b.id),
    suggestedRouteBookId: topMatches[0]?.id,
    isDemoNotice: true,
  }
}
