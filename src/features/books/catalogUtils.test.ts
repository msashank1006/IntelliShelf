import { describe, expect, it } from 'vitest'
import { INITIAL_BOOKS } from '@/data/books'
import { INITIAL_COPIES } from '@/data/copies'
import { DEFAULT_LIBRARY_LAYOUT } from '@/data/libraryLayout'
import { INITIAL_STUDENTS } from '@/data/seedState'
import {
  buildContentRecommendations,
  filterAndSortBooks,
  getBookAvailability,
} from '@/features/books/catalogUtils'

describe('catalogUtils', () => {
  it('contains at least 100 books with valid availability mapping', () => {
    expect(INITIAL_BOOKS.length).toBeGreaterThanOrEqual(100)
    const sample = getBookAvailability('book-001', INITIAL_COPIES, DEFAULT_LIBRARY_LAYOUT)
    expect(sample.totalCopies).toBeGreaterThan(0)
    expect(sample.primaryRack).not.toBeNull()
  })

  it('filters by query, subject, difficulty, and availability', () => {
    const javaBeginner = filterAndSortBooks(INITIAL_BOOKS, INITIAL_COPIES, DEFAULT_LIBRARY_LAYOUT, {
      subject: 'Java',
      difficulty: 'Beginner',
      availability: 'available',
    })
    expect(javaBeginner.length).toBeGreaterThan(0)
    expect(javaBeginner.every((b) => b.subject === 'Java' && b.difficulty === 'Beginner')).toBe(
      true,
    )

    const osMatch = filterAndSortBooks(INITIAL_BOOKS, INITIAL_COPIES, DEFAULT_LIBRARY_LAYOUT, {
      query: 'Operating System Concepts',
    })
    expect(osMatch.some((b) => b.title === 'Operating System Concepts')).toBe(true)
  })

  it('produces personalized content recommendations with clear reasons', () => {
    const recs = buildContentRecommendations({
      books: INITIAL_BOOKS,
      copies: INITIAL_COPIES,
      layout: DEFAULT_LIBRARY_LAYOUT,
      student: INITIAL_STUDENTS[0],
      favoriteIds: ['book-001'],
      recentlyViewedIds: ['book-025'],
      limit: 6,
    })
    expect(recs).toHaveLength(6)
    expect(recs[0].reasons.length).toBeGreaterThan(0)
    expect(recs[0].score).toBeGreaterThanOrEqual(recs[5].score)
  })
})
