import type {
  AssistantMessage,
  Book,
  BookCopy,
  BorrowingTransaction,
  LibraryLayout,
  LibrarySettings,
  NavigationRoute,
  Reservation,
  Student,
} from '@/types/library'

/**
 * Service contracts prepared for replacing local demonstration stores with Supabase & Gemini APIs.
 */
export interface CatalogServiceContract {
  listBooks(): Promise<Book[]>
  getBookById(bookId: string): Promise<Book | null>
  listCopiesByBook(bookId: string): Promise<BookCopy[]>
  upsertBook(book: Book): Promise<Book>
  deleteBook(bookId: string): Promise<void>
}

export interface NavigationServiceContract {
  getLayout(): Promise<LibraryLayout>
  saveLayout(layout: LibraryLayout): Promise<void>
  calculateRoute(params: {
    startNodeId: string
    destinationNodeId: string
    accessibleOnly: boolean
  }): Promise<NavigationRoute>
}

export interface AssistantSendOptions {
  sessionId?: string
  recentBookIds?: string[]
  persist?: boolean
}

export interface AssistantServiceContract {
  readonly mode: 'local-demo' | 'gemini-proxy'
  sendMessage(
    prompt: string,
    history: AssistantMessage[],
    options?: AssistantSendOptions,
  ): Promise<AssistantMessage>
}

export interface CirculationServiceContract {
  listStudents(): Promise<Student[]>
  listReservations(): Promise<Reservation[]>
  listTransactions(): Promise<BorrowingTransaction[]>
  getSettings(): Promise<LibrarySettings>
}
