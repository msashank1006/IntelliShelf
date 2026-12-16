export type BookDifficulty = 'Beginner' | 'Intermediate' | 'Advanced'

export type CopyStatus = 'available' | 'borrowed' | 'reserved' | 'maintenance' | 'missing'

export type CopyCondition = 'Excellent' | 'Good' | 'Fair' | 'Needs Repair'

export type SubjectCategory =
  | 'Programming'
  | 'Java'
  | 'Python'
  | 'Data Structures'
  | 'Algorithms'
  | 'Operating Systems'
  | 'DBMS'
  | 'Computer Networks'
  | 'Artificial Intelligence'
  | 'Machine Learning'
  | 'Cybersecurity'
  | 'Engineering Mathematics'
  | 'Software Engineering'
  | 'Web Development'
  | 'Cloud Computing'
  | 'Electronics'
  | 'General Reading'

export type CoverMotif =
  | 'swiss-grid'
  | 'arch-frame'
  | 'diagonal-band'
  | 'split-monolith'
  | 'orbital-rings'
  | 'editorial-stripe'

export interface Book {
  id: string
  title: string
  author: string
  description: string
  subject: SubjectCategory
  category: string
  difficulty: BookDifficulty
  topics: string[]
  edition?: string
  publisher?: string
  publicationYear?: number
  isbn?: string
  coverUrl?: string
  coverMotif?: CoverMotif
  coverAccent: string
  coverSecondary: string
  callNumber: string
  pages?: number
}

export interface BookCopy {
  id: string
  bookId: string
  accessionNumber: string
  floorId: string
  sectionId: string
  rackId: string | null
  shelfNumber: number | null
  status: CopyStatus
  condition: CopyCondition
  qrCodeValue: string
}

export interface Shelf {
  shelfNumber: number
  label: string
  capacity: number
  subjectTag: SubjectCategory
}

export interface Rack {
  id: string
  code: string
  floorId: string
  sectionId: string
  label: string
  subject: SubjectCategory
  x: number
  z: number
  width: number
  depth: number
  rotationY: number
  shelfCount: number
  shelves: Shelf[]
  accessNodeId: string
}

export interface LibrarySection {
  id: string
  floorId: string
  name: string
  subjectArea: string
  color: string
  bounds: { x: number; z: number; width: number; depth: number }
}

export type FixtureKind =
  | 'wall'
  | 'door'
  | 'window'
  | 'reception'
  | 'counter'
  | 'table'
  | 'chair'
  | 'stairs'
  | 'elevator'
  | 'entrance'
  | 'study-zone'

export interface LibraryFixture {
  id: string
  floorId: string
  kind: FixtureKind
  label: string
  x: number
  z: number
  width: number
  depth: number
  height: number
  rotationY?: number
}

export type NavigationNodeKind =
  | 'entrance'
  | 'reception'
  | 'counter'
  | 'study'
  | 'corridor'
  | 'rack-access'
  | 'stairs'
  | 'elevator'
  | 'checkpoint'

export interface NavigationNode {
  id: string
  floorId: string
  label: string
  kind: NavigationNodeKind
  x: number
  z: number
  isCheckpoint?: boolean
  accessible?: boolean
}

export interface NavigationEdge {
  from: string
  to: string
  weight: number
  isVertical?: boolean
  verticalKind?: 'stairs' | 'elevator'
  accessible: boolean
}

export interface LibraryFloor {
  id: string
  level: number
  name: string
  shortName: string
  width: number
  depth: number
  elevationY: number
}

export interface LibraryLayout {
  version: number
  name: string
  floors: LibraryFloor[]
  sections: LibrarySection[]
  racks: Rack[]
  fixtures: LibraryFixture[]
  nodes: NavigationNode[]
  edges: NavigationEdge[]
}

export interface NavigationStep {
  nodeId: string
  floorId: string
  floorName: string
  instruction: string
  distanceMeters: number
  x: number
  z: number
  isFloorTransition?: boolean
}

export interface NavigationRoute {
  id: string
  startNodeId: string
  destinationNodeId: string
  destinationRackId?: string
  destinationShelfNumber?: number
  accessibleOnly: boolean
  nodeIds: string[]
  steps: NavigationStep[]
  totalDistanceMeters: number
  estimatedSeconds: number
  reachable: boolean
  errorReason?: string
}

export type QRPayload =
  | {
      v: 1
      type: 'book'
      copyId: string
      bookId: string
      accessionNumber: string
    }
  | {
      v: 1
      type: 'location'
      nodeId: string
      floorId: string
      label: string
    }
  | {
      v: 1
      type: 'rack'
      rackId: string
      floorId: string
      code: string
    }

export interface Student {
  id: string
  studentCode: string
  name: string
  email: string
  department: string
  academicYear: string
  interests: SubjectCategory[]
  preferredDifficulty: BookDifficulty
  status: 'active' | 'suspended'
  joinedAt: string
}

export type ReservationStatus =
  'pending' | 'approved' | 'ready' | 'completed' | 'cancelled' | 'expired'

export interface Reservation {
  id: string
  studentId: string
  bookId: string
  copyId: string
  floorId: string
  rackCode: string
  shelfNumber: number
  status: ReservationStatus
  createdAt: string
  expiresAt: string
  pickupDesk: string
}

export interface BorrowingTransaction {
  id: string
  studentId: string
  bookId: string
  copyId: string
  borrowedAt: string
  dueAt: string
  returnedAt: string | null
  renewalCount?: number
  status: 'borrowed' | 'returned' | 'overdue'
  readingProgress: number
}

export type RenewalRequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled'

export interface RenewalRequest {
  id: string
  loanId: string
  studentId: string
  bookId: string
  requestedDays: number
  reason: string
  status: RenewalRequestStatus
  reviewerNote?: string
  reviewedAt?: string | null
  createdAt: string
}

export type LoanReminderType = '5_day' | '1_day' | 'due_date' | 'overdue'

export interface LoanReminder {
  id: string
  loanId: string
  studentId: string
  reminderType: LoanReminderType
  scheduledFor: string
  emailStatus: 'sent' | 'pending' | 'skipped_no_provider' | 'failed'
  sentAt: string
}

export type NotificationCategory =
  'reservation' | 'availability' | 'due-date' | 'announcement' | 'renewal' | 'overdue'

export interface Notification {
  id: string
  studentId: string
  category: NotificationCategory
  title: string
  message: string
  createdAt: string
  read: boolean
  actionTo?: string
}

export interface ReadingList {
  id: string
  studentId: string
  name: string
  description: string
  bookIds: string[]
  updatedAt: string
}

export interface LibrarySettings {
  libraryName: string
  openingHours: string
  defaultLoanDays: number
  maxBorrowLimit: number
  maxReservationsLimit: number
  dailyOverdueFineInr?: number
  defaultStartNodeId: string
  accessibleRouteDefault: boolean
  qrPrefix: string
}

export interface AssistantMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  recommendedBookIds?: string[]
  suggestedRouteBookId?: string
  bookReasons?: Record<string, string>
  modelUsed?: string
  groundingSource?: 'gemini-db-grounded' | 'supabase-account-rls' | 'local-catalog-fallback'
  isDemoNotice?: boolean
  errorCode?: string
}
