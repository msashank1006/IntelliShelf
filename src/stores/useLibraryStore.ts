import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { INITIAL_BOOKS } from '@/data/books'
import { INITIAL_COPIES } from '@/data/copies'
import { DEFAULT_LIBRARY_LAYOUT } from '@/data/libraryLayout'
import {
  INITIAL_NOTIFICATIONS,
  INITIAL_READING_LISTS,
  INITIAL_RESERVATIONS,
  INITIAL_SETTINGS,
  INITIAL_STUDENTS,
  INITIAL_TRANSACTIONS,
} from '@/data/seedState'
import { encodeQRPayload } from '@/features/qr/qrCodec'
import type {
  Book,
  BookCopy,
  BookDifficulty,
  BorrowingTransaction,
  CopyCondition,
  CopyStatus,
  LibraryLayout,
  LibrarySettings,
  Notification,
  QRPayload,
  Rack,
  ReadingList,
  Reservation,
  ReservationStatus,
  Student,
  SubjectCategory,
} from '@/types/library'

export type DemoRole = 'guest' | 'student' | 'librarian'

export interface QRScanHistoryEntry {
  id: string
  scannedAt: string
  raw: string
  type: QRPayload['type'] | 'invalid'
  summary: string
}

interface LibraryPersistedState {
  books: Book[]
  copies: BookCopy[]
  layout: LibraryLayout
  students: Student[]
  activeStudentId: string
  demoRole: DemoRole
  onboardingCompleted: boolean
  favorites: string[]
  recentlyViewedIds: string[]
  recentSearches: string[]
  readingProgressByBookId: Record<string, number>
  readingLists: ReadingList[]
  reservations: Reservation[]
  transactions: BorrowingTransaction[]
  notifications: Notification[]
  settings: LibrarySettings
  currentStartNodeId: string
  selectedNavigationBookId: string
  selectedNavigationCopyId: string | null
  qrScanHistory: QRScanHistoryEntry[]
  qrScansCount: number
  navigationRoutesCount: number
}

interface LibraryActions {
  setDemoRole: (role: DemoRole) => void
  setActiveStudentId: (studentId: string) => void
  completeOnboarding: (updates: {
    department: string
    academicYear: string
    interests: SubjectCategory[]
    preferredDifficulty: BookDifficulty
  }) => void
  updateStudentProfile: (
    studentId: string,
    updates: Partial<
      Pick<
        Student,
        'name' | 'department' | 'academicYear' | 'interests' | 'preferredDifficulty' | 'status'
      >
    >,
  ) => void

  toggleFavorite: (bookId: string) => void
  recordBookView: (bookId: string) => void
  recordSearch: (query: string) => void
  setNavigationTarget: (bookId: string, copyId?: string | null) => void
  setStartNodeId: (nodeId: string) => void
  incrementNavigationRoutesCount: () => void

  // Reading lists & progress
  updateReadingProgress: (bookId: string, progress: number) => void
  createReadingList: (name: string, description: string) => void
  renameReadingList: (listId: string, name: string, description: string) => void
  addBookToReadingList: (listId: string, bookId: string) => void
  removeBookFromReadingList: (listId: string, bookId: string) => void

  // Reservations
  createReservation: (bookId: string, copyId?: string) => { ok: boolean; message: string }
  cancelReservation: (reservationId: string) => void
  updateReservationStatus: (reservationId: string, status: ReservationStatus) => void

  // Transactions (Borrow / Return)
  issueBookCopy: (studentId: string, copyId: string) => { ok: boolean; message: string }
  returnBookCopy: (transactionId: string) => { ok: boolean; message: string }

  // Notifications
  markNotificationRead: (notificationId: string) => void
  markAllNotificationsRead: () => void

  // Books CRUD (Librarian)
  upsertBook: (book: Book) => void
  deleteBook: (bookId: string) => { ok: boolean; message: string }

  // Copies CRUD (Librarian)
  addBookCopy: (copy: Omit<BookCopy, 'id' | 'qrCodeValue'>) => BookCopy
  updateBookCopy: (copyId: string, updates: Partial<Omit<BookCopy, 'id' | 'qrCodeValue'>>) => void

  // Layout & Racks (Librarian)
  updateLayout: (layout: LibraryLayout) => void
  updateRack: (rackId: string, updates: Partial<Rack>) => void
  resetLayout: () => void

  // QR
  recordQRScan: (entry: Omit<QRScanHistoryEntry, 'id' | 'scannedAt'>) => void

  // Settings & Reset
  updateSettings: (updates: Partial<LibrarySettings>) => void
  resetDemoData: () => void
}

export type LibraryStore = LibraryPersistedState & LibraryActions

function getDefaultPersistedState(): LibraryPersistedState {
  return {
    books: INITIAL_BOOKS,
    copies: INITIAL_COPIES,
    layout: DEFAULT_LIBRARY_LAYOUT,
    students: INITIAL_STUDENTS,
    activeStudentId: 'stu-001',
    demoRole: 'student',
    onboardingCompleted: true,
    favorites: ['book-001', 'book-025', 'book-049', 'book-037'],
    recentlyViewedIds: ['book-025', 'book-031', 'book-049', 'book-080'],
    recentSearches: ['Algorithms', 'Operating System Concepts', 'Python'],
    readingProgressByBookId: {
      'book-025': 64,
      'book-037': 32,
      'book-001': 100,
    },
    readingLists: INITIAL_READING_LISTS,
    reservations: INITIAL_RESERVATIONS,
    transactions: INITIAL_TRANSACTIONS,
    notifications: INITIAL_NOTIFICATIONS,
    settings: INITIAL_SETTINGS,
    currentStartNodeId: INITIAL_SETTINGS.defaultStartNodeId,
    selectedNavigationBookId: 'book-025',
    selectedNavigationCopyId: 'copy-0058',
    qrScanHistory: [],
    qrScansCount: 14,
    navigationRoutesCount: 28,
  }
}

export const useLibraryStore = create<LibraryStore>()(
  persist(
    (set, get) => ({
      ...getDefaultPersistedState(),

      setDemoRole: (role) => set({ demoRole: role }),

      setActiveStudentId: (studentId) => set({ activeStudentId: studentId }),

      completeOnboarding: (updates) =>
        set((state) => ({
          onboardingCompleted: true,
          demoRole: 'student',
          students: state.students.map((stu) =>
            stu.id === state.activeStudentId ? { ...stu, ...updates } : stu,
          ),
        })),

      updateStudentProfile: (studentId, updates) =>
        set((state) => ({
          students: state.students.map((stu) =>
            stu.id === studentId ? { ...stu, ...updates } : stu,
          ),
        })),

      toggleFavorite: (bookId) =>
        set((state) => {
          const exists = state.favorites.includes(bookId)
          return {
            favorites: exists
              ? state.favorites.filter((id) => id !== bookId)
              : [bookId, ...state.favorites],
          }
        }),

      recordBookView: (bookId) =>
        set((state) => ({
          recentlyViewedIds: [
            bookId,
            ...state.recentlyViewedIds.filter((id) => id !== bookId),
          ].slice(0, 12),
        })),

      recordSearch: (query) => {
        const trimmed = query.trim()
        if (!trimmed) return
        set((state) => ({
          recentSearches: [
            trimmed,
            ...state.recentSearches.filter((q) => q.toLowerCase() !== trimmed.toLowerCase()),
          ].slice(0, 6),
        }))
      },

      setNavigationTarget: (bookId, copyId = null) =>
        set((state) => {
          const fallbackCopy =
            state.copies.find((c) => c.bookId === bookId && c.status === 'available') ??
            state.copies.find((c) => c.bookId === bookId) ??
            null
          return {
            selectedNavigationBookId: bookId,
            selectedNavigationCopyId: copyId ?? fallbackCopy?.id ?? null,
          }
        }),

      setStartNodeId: (nodeId) => set({ currentStartNodeId: nodeId }),

      incrementNavigationRoutesCount: () =>
        set((state) => ({ navigationRoutesCount: state.navigationRoutesCount + 1 })),

      updateReadingProgress: (bookId, progress) => {
        const clamped = Math.max(0, Math.min(100, Math.round(progress)))
        set((state) => ({
          readingProgressByBookId: {
            ...state.readingProgressByBookId,
            [bookId]: clamped,
          },
          transactions: state.transactions.map((txn) =>
            txn.studentId === state.activeStudentId &&
            txn.bookId === bookId &&
            txn.status !== 'returned'
              ? { ...txn, readingProgress: clamped }
              : txn,
          ),
        }))
      },

      createReadingList: (name, description) =>
        set((state) => ({
          readingLists: [
            {
              id: `list-${Date.now()}`,
              studentId: state.activeStudentId,
              name: name.trim(),
              description: description.trim(),
              bookIds: [],
              updatedAt: new Date().toISOString().slice(0, 10),
            },
            ...state.readingLists,
          ],
        })),

      renameReadingList: (listId, name, description) =>
        set((state) => ({
          readingLists: state.readingLists.map((list) =>
            list.id === listId
              ? {
                  ...list,
                  name: name.trim(),
                  description: description.trim(),
                  updatedAt: new Date().toISOString().slice(0, 10),
                }
              : list,
          ),
        })),

      addBookToReadingList: (listId, bookId) =>
        set((state) => ({
          readingLists: state.readingLists.map((list) =>
            list.id === listId && !list.bookIds.includes(bookId)
              ? {
                  ...list,
                  bookIds: [...list.bookIds, bookId],
                  updatedAt: new Date().toISOString().slice(0, 10),
                }
              : list,
          ),
        })),

      removeBookFromReadingList: (listId, bookId) =>
        set((state) => ({
          readingLists: state.readingLists.map((list) =>
            list.id === listId
              ? {
                  ...list,
                  bookIds: list.bookIds.filter((id) => id !== bookId),
                  updatedAt: new Date().toISOString().slice(0, 10),
                }
              : list,
          ),
        })),

      createReservation: (bookId, copyId) => {
        const state = get()
        const studentId = state.activeStudentId
        const activeCount = state.reservations.filter(
          (r) =>
            r.studentId === studentId &&
            (r.status === 'pending' || r.status === 'approved' || r.status === 'ready'),
        ).length

        if (activeCount >= state.settings.maxReservationsLimit) {
          return {
            ok: false,
            message: `Reservation limit reached (max ${state.settings.maxReservationsLimit} active reservations).`,
          }
        }

        const duplicate = state.reservations.some(
          (r) =>
            r.studentId === studentId &&
            r.bookId === bookId &&
            (r.status === 'pending' || r.status === 'approved' || r.status === 'ready'),
        )
        if (duplicate) {
          return {
            ok: false,
            message: 'You already have an active reservation for this title.',
          }
        }

        const targetCopy = copyId
          ? state.copies.find((c) => c.id === copyId && c.bookId === bookId)
          : state.copies.find((c) => c.bookId === bookId && c.status === 'available')

        if (!targetCopy || targetCopy.status !== 'available') {
          return {
            ok: false,
            message: 'No available copy is currently free for reservation.',
          }
        }

        const rack = state.layout.racks.find((r) => r.id === targetCopy.rackId)
        const today = new Date()
        const expires = new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000)

        const newReservation: Reservation = {
          id: `res-${Date.now().toString().slice(-5)}`,
          studentId,
          bookId,
          copyId: targetCopy.id,
          floorId: targetCopy.floorId,
          rackCode: rack?.code ?? 'Desk',
          shelfNumber: targetCopy.shelfNumber ?? 1,
          status: 'pending',
          createdAt: today.toISOString().slice(0, 10),
          expiresAt: expires.toISOString().slice(0, 10),
          pickupDesk: 'Ground Floor Issue & Return Counter',
        }

        const book = state.books.find((b) => b.id === bookId)
        const notification: Notification = {
          id: `not-${Date.now()}`,
          studentId,
          category: 'reservation',
          title: 'Reservation submitted (Demo)',
          message: `${book?.title ?? 'Book'} (${targetCopy.accessionNumber}) is pending librarian approval.`,
          createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
          read: false,
          actionTo: '/student/reservations',
        }

        set({
          reservations: [newReservation, ...state.reservations],
          copies: state.copies.map((c) =>
            c.id === targetCopy.id ? { ...c, status: 'reserved' as CopyStatus } : c,
          ),
          notifications: [notification, ...state.notifications],
        })

        return {
          ok: true,
          message: `Reserved copy ${targetCopy.accessionNumber} for pickup.`,
        }
      },

      cancelReservation: (reservationId) =>
        set((state) => {
          const target = state.reservations.find((r) => r.id === reservationId)
          if (!target) return state
          return {
            reservations: state.reservations.map((r) =>
              r.id === reservationId ? { ...r, status: 'cancelled' } : r,
            ),
            copies: state.copies.map((c) =>
              c.id === target.copyId && c.status === 'reserved' ? { ...c, status: 'available' } : c,
            ),
          }
        }),

      updateReservationStatus: (reservationId, status) =>
        set((state) => {
          const target = state.reservations.find((r) => r.id === reservationId)
          if (!target) return state
          const releaseCopy = status === 'cancelled' || status === 'expired'
          return {
            reservations: state.reservations.map((r) =>
              r.id === reservationId ? { ...r, status } : r,
            ),
            copies: releaseCopy
              ? state.copies.map((c) =>
                  c.id === target.copyId && c.status === 'reserved'
                    ? { ...c, status: 'available' }
                    : c,
                )
              : state.copies,
          }
        }),

      issueBookCopy: (studentId, copyId) => {
        const state = get()
        const copy = state.copies.find((c) => c.id === copyId)
        if (!copy) {
          return { ok: false, message: 'Physical copy not found.' }
        }
        if (copy.status !== 'available' && copy.status !== 'reserved') {
          return { ok: false, message: `Copy ${copy.accessionNumber} is currently ${copy.status}.` }
        }

        const activeLoans = state.transactions.filter(
          (t) => t.studentId === studentId && t.status !== 'returned',
        ).length
        if (activeLoans >= state.settings.maxBorrowLimit) {
          return {
            ok: false,
            message: `Student has reached max borrow limit (${state.settings.maxBorrowLimit}).`,
          }
        }

        const now = new Date()
        const due = new Date(now.getTime() + state.settings.defaultLoanDays * 24 * 60 * 60 * 1000)
        const txn: BorrowingTransaction = {
          id: `txn-${Date.now().toString().slice(-5)}`,
          studentId,
          bookId: copy.bookId,
          copyId: copy.id,
          borrowedAt: now.toISOString().slice(0, 10),
          dueAt: due.toISOString().slice(0, 10),
          returnedAt: null,
          status: 'borrowed',
          readingProgress: 0,
        }

        set({
          transactions: [txn, ...state.transactions],
          copies: state.copies.map((c) => (c.id === copy.id ? { ...c, status: 'borrowed' } : c)),
          reservations: state.reservations.map((r) =>
            r.copyId === copy.id && (r.status === 'approved' || r.status === 'ready')
              ? { ...r, status: 'completed' }
              : r,
          ),
        })

        return { ok: true, message: `Issued ${copy.accessionNumber} successfully.` }
      },

      returnBookCopy: (transactionId) => {
        const state = get()
        const txn = state.transactions.find((t) => t.id === transactionId)
        if (!txn || txn.status === 'returned') {
          return { ok: false, message: 'Active loan record not found.' }
        }

        const today = new Date().toISOString().slice(0, 10)
        set({
          transactions: state.transactions.map((t) =>
            t.id === transactionId
              ? { ...t, status: 'returned', returnedAt: today, readingProgress: 100 }
              : t,
          ),
          copies: state.copies.map((c) =>
            c.id === txn.copyId ? { ...c, status: 'available' } : c,
          ),
        })

        return { ok: true, message: 'Book copy returned and marked available on shelf.' }
      },

      markNotificationRead: (notificationId) =>
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === notificationId ? { ...n, read: true } : n,
          ),
        })),

      markAllNotificationsRead: () =>
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.studentId === state.activeStudentId ? { ...n, read: true } : n,
          ),
        })),

      upsertBook: (book) =>
        set((state) => {
          const exists = state.books.some((b) => b.id === book.id)
          return {
            books: exists
              ? state.books.map((b) => (b.id === book.id ? book : b))
              : [book, ...state.books],
          }
        }),

      deleteBook: (bookId) => {
        const state = get()
        const hasActiveLoan = state.transactions.some(
          (t) => t.bookId === bookId && t.status !== 'returned',
        )
        if (hasActiveLoan) {
          return {
            ok: false,
            message: 'Cannot delete a book with active borrowed copies. Return loans first.',
          }
        }
        set({
          books: state.books.filter((b) => b.id !== bookId),
          copies: state.copies.filter((c) => c.bookId !== bookId),
          favorites: state.favorites.filter((id) => id !== bookId),
          reservations: state.reservations.filter((r) => r.bookId !== bookId),
        })
        return { ok: true, message: 'Book and associated unloaned copies removed.' }
      },

      addBookCopy: (copyInput) => {
        const state = get()
        const id = `copy-${Date.now().toString().slice(-6)}`
        const qrCodeValue = encodeQRPayload(
          {
            v: 1,
            type: 'book',
            copyId: id,
            bookId: copyInput.bookId,
            accessionNumber: copyInput.accessionNumber,
          },
          state.settings.qrPrefix,
        )
        const newCopy: BookCopy = { ...copyInput, id, qrCodeValue }
        set({ copies: [newCopy, ...state.copies] })
        return newCopy
      },

      updateBookCopy: (copyId, updates) =>
        set((state) => ({
          copies: state.copies.map((copy) =>
            copy.id === copyId
              ? {
                  ...copy,
                  ...updates,
                  condition: (updates.condition ?? copy.condition) as CopyCondition,
                }
              : copy,
          ),
        })),

      updateLayout: (layout) => set({ layout }),

      updateRack: (rackId, updates) =>
        set((state) => ({
          layout: {
            ...state.layout,
            racks: state.layout.racks.map((rack) =>
              rack.id === rackId ? { ...rack, ...updates } : rack,
            ),
          },
        })),

      resetLayout: () =>
        set((state) => ({
          layout: DEFAULT_LIBRARY_LAYOUT,
          currentStartNodeId: state.settings.defaultStartNodeId,
        })),

      recordQRScan: (entry) =>
        set((state) => ({
          qrScansCount: state.qrScansCount + 1,
          qrScanHistory: [
            {
              ...entry,
              id: `scan-${Date.now()}`,
              scannedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            },
            ...state.qrScanHistory,
          ].slice(0, 15),
        })),

      updateSettings: (updates) =>
        set((state) => ({
          settings: { ...state.settings, ...updates },
        })),

      resetDemoData: () => set(getDefaultPersistedState()),
    }),
    {
      name: 'intellishelf-demo-state-v2',
      version: 2,
    },
  ),
)
