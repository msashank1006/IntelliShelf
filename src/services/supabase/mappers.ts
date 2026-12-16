import type { Database } from '@/types/database'
import type {
  Book,
  BookCopy,
  BookDifficulty,
  BorrowingTransaction,
  CopyCondition,
  CopyStatus,
  CoverMotif,
  FixtureKind,
  LibraryFloor,
  LibraryLayout,
  LibrarySettings,
  LoanReminder,
  LoanReminderType,
  NavigationNodeKind,
  Notification,
  NotificationCategory,
  Rack,
  ReadingList,
  RenewalRequest,
  Reservation,
  ReservationStatus,
  Student,
  SubjectCategory,
} from '@/types/library'

type BookRow = Database['public']['Tables']['books']['Row']
type BookCopyRow = Database['public']['Tables']['book_copies']['Row']
type LoanRow = Database['public']['Tables']['loans']['Row']
type ReservationRow = Database['public']['Tables']['reservations']['Row']
type NotificationRow = Database['public']['Tables']['notifications']['Row']
type LibrarySettingsRow = Database['public']['Tables']['library_settings']['Row']
type RenewalRequestRow = Database['public']['Tables']['renewal_requests']['Row']
type LoanReminderRow = Database['public']['Tables']['loan_reminders']['Row']
type RackRow = Database['public']['Tables']['racks']['Row']
type ShelfRow = Database['public']['Tables']['shelves']['Row']
type FloorRow = Database['public']['Tables']['library_floors']['Row']
type SectionRow = Database['public']['Tables']['library_sections']['Row']
type ObstacleRow = Database['public']['Tables']['library_obstacles']['Row']
type NavNodeRow = Database['public']['Tables']['navigation_nodes']['Row']
type NavEdgeRow = Database['public']['Tables']['navigation_edges']['Row']

export function mapBookRow(row: BookRow): Book {
  return {
    id: row.legacy_code ?? row.id,
    title: row.title,
    author: row.author_display,
    description: row.description,
    subject: row.subject as SubjectCategory,
    category: row.category,
    difficulty: row.difficulty as BookDifficulty,
    topics: row.topics ?? [],
    edition: row.edition ?? undefined,
    publisher: row.publisher ?? undefined,
    publicationYear: row.publication_year ?? undefined,
    isbn: row.isbn ?? undefined,
    coverUrl: row.cover_url ?? undefined,
    coverMotif: (row.cover_motif as CoverMotif | null) ?? undefined,
    coverAccent: row.cover_accent,
    coverSecondary: row.cover_secondary,
    callNumber: row.call_number,
    pages: row.pages ?? undefined,
  }
}

export function mapCopyRow(
  row: BookCopyRow,
  bookUuidToKey: Map<string, string>,
  rackUuidToKey: Map<string, string>,
): BookCopy {
  const statusMap: Record<string, CopyStatus> = {
    available: 'available',
    borrowed: 'borrowed',
    reserved: 'reserved',
    maintenance: 'maintenance',
    missing: 'missing',
    lost: 'missing',
  }

  return {
    id: row.legacy_code ?? row.id,
    bookId: bookUuidToKey.get(row.book_id) ?? row.book_id,
    accessionNumber: row.accession_number,
    floorId: row.floor_code,
    sectionId: row.section_code,
    rackId: row.rack_id ? (rackUuidToKey.get(row.rack_id) ?? row.rack_id) : null,
    shelfNumber: row.shelf_number,
    status: statusMap[row.status] ?? 'available',
    condition: row.condition as CopyCondition,
    qrCodeValue: row.qr_identifier,
  }
}

export function mapLoanRow(
  row: LoanRow,
  bookUuidToKey: Map<string, string>,
  copyUuidToKey: Map<string, string>,
): BorrowingTransaction {
  return {
    id: row.id,
    studentId: row.student_id,
    bookId: bookUuidToKey.get(row.book_id) ?? row.book_id,
    copyId: copyUuidToKey.get(row.book_copy_id) ?? row.book_copy_id,
    borrowedAt: row.borrowed_at.slice(0, 10),
    dueAt: row.due_at.slice(0, 10),
    returnedAt: row.returned_at ? row.returned_at.slice(0, 10) : null,
    renewalCount: row.renewal_count ?? 0,
    status: row.status,
    readingProgress: row.reading_progress,
  }
}

export function mapRenewalRequestRow(
  row: RenewalRequestRow,
  bookUuidToKey: Map<string, string>,
): RenewalRequest {
  return {
    id: row.id,
    loanId: row.loan_id,
    studentId: row.student_id,
    bookId: bookUuidToKey.get(row.book_id) ?? row.book_id,
    requestedDays: row.requested_days,
    reason: row.reason,
    status: row.status,
    reviewerNote: row.reviewer_note ?? undefined,
    reviewedAt: row.reviewed_at ? row.reviewed_at.slice(0, 10) : null,
    createdAt: row.created_at.slice(0, 10),
  }
}

export function mapLoanReminderRow(row: LoanReminderRow): LoanReminder {
  return {
    id: row.id,
    loanId: row.loan_id,
    studentId: row.student_id,
    reminderType: row.reminder_type as LoanReminderType,
    scheduledFor: row.scheduled_for,
    emailStatus: row.email_status,
    sentAt: row.sent_at.slice(0, 16).replace('T', ' '),
  }
}

export function mapReservationRow(
  row: ReservationRow,
  bookUuidToKey: Map<string, string>,
  copyUuidToKey: Map<string, string>,
): Reservation {
  const statusMap: Record<string, ReservationStatus> = {
    pending: 'pending',
    approved: 'approved',
    ready: 'ready',
    collected: 'completed',
    cancelled: 'cancelled',
    expired: 'expired',
  }
  return {
    id: row.id,
    studentId: row.student_id,
    bookId: bookUuidToKey.get(row.book_id) ?? row.book_id,
    copyId: row.book_copy_id ? (copyUuidToKey.get(row.book_copy_id) ?? row.book_copy_id) : '',
    floorId: row.floor_code,
    rackCode: row.rack_code ?? '',
    shelfNumber: row.shelf_number ?? 1,
    status: statusMap[row.status] ?? 'pending',
    createdAt: row.created_at.slice(0, 10),
    expiresAt: row.expires_at.slice(0, 10),
    pickupDesk: row.pickup_desk,
  }
}

export function mapNotificationRow(row: NotificationRow): Notification {
  return {
    id: row.id,
    studentId: row.user_id,
    category: row.category as NotificationCategory,
    title: row.title,
    message: row.message,
    createdAt: row.created_at.slice(0, 16).replace('T', ' '),
    read: row.is_read,
    actionTo: row.action_route ?? undefined,
  }
}

export function mapSettingsRow(row: LibrarySettingsRow): LibrarySettings {
  return {
    libraryName: row.library_name,
    openingHours: row.opening_hours,
    defaultLoanDays: row.default_loan_days,
    maxBorrowLimit: row.max_borrow_limit,
    maxReservationsLimit: row.max_reservations_limit,
    dailyOverdueFineInr: Number(row.daily_overdue_fine_inr ?? 0),
    defaultStartNodeId: row.default_start_node_key,
    accessibleRouteDefault: row.accessible_route_default,
    qrPrefix: row.qr_prefix,
  }
}

export function mapLayoutRows(params: {
  name: string
  version: number
  floors: FloorRow[]
  sections: SectionRow[]
  racks: RackRow[]
  shelves: ShelfRow[]
  obstacles: ObstacleRow[]
  nodes: NavNodeRow[]
  edges: NavEdgeRow[]
}): LibraryLayout {
  const shelvesByRack = new Map<string, ShelfRow[]>()
  for (const s of params.shelves) {
    const list = shelvesByRack.get(s.rack_id) ?? []
    list.push(s)
    shelvesByRack.set(s.rack_id, list)
  }

  const floors: LibraryFloor[] = params.floors.map((f) => ({
    id: f.floor_code,
    level: f.level,
    name: f.name,
    shortName: f.short_name,
    width: Number(f.width),
    depth: Number(f.depth),
    elevationY: Number(f.elevation_y),
  }))

  const racks: Rack[] = params.racks.map((r) => {
    const rackShelves = (shelvesByRack.get(r.id) ?? []).sort(
      (a, b) => a.shelf_number - b.shelf_number,
    )
    return {
      id: r.legacy_rack_id ?? r.id,
      code: r.rack_code,
      floorId: r.floor_code,
      sectionId: r.section_code,
      label: r.label,
      subject: r.subject as SubjectCategory,
      x: Number(r.x),
      z: Number(r.z),
      width: Number(r.width),
      depth: Number(r.depth),
      rotationY: Number(r.rotation_y),
      shelfCount: r.shelf_count,
      accessNodeId: r.access_node_key,
      shelves: rackShelves.map((sh) => ({
        shelfNumber: sh.shelf_number,
        label: sh.label,
        capacity: sh.capacity,
        subjectTag: sh.subject_tag as SubjectCategory,
      })),
    }
  })

  return {
    version: params.version,
    name: params.name,
    floors,
    sections: params.sections.map((s) => ({
      id: s.section_code,
      floorId: s.floor_code,
      name: s.name,
      subjectArea: s.subject_area,
      color: s.color,
      bounds: {
        x: Number(s.x),
        z: Number(s.z),
        width: Number(s.width),
        depth: Number(s.depth),
      },
    })),
    racks,
    fixtures: params.obstacles.map((o) => ({
      id: o.obstacle_code,
      floorId: o.floor_code,
      kind: o.kind as FixtureKind,
      label: o.label,
      x: Number(o.x),
      z: Number(o.z),
      width: Number(o.width),
      depth: Number(o.depth),
      height: Number(o.height),
      rotationY: Number(o.rotation_y),
    })),
    nodes: params.nodes.map((n) => ({
      id: n.node_key,
      floorId: n.floor_code,
      label: n.label,
      kind: n.kind as NavigationNodeKind,
      x: Number(n.x),
      z: Number(n.z),
      isCheckpoint: n.is_checkpoint,
      accessible: n.accessible,
    })),
    edges: params.edges.map((e) => ({
      from: e.from_node_key,
      to: e.to_node_key,
      weight: Number(e.weight),
      isVertical: e.is_vertical,
      verticalKind: (e.vertical_kind as 'stairs' | 'elevator' | null) ?? undefined,
      accessible: e.accessible,
    })),
  }
}

export function mapStudentProfileRow(params: {
  userId: string
  fullName: string
  email: string
  studentCode: string
  department: string
  academicYear: string
  preferredDifficulty: BookDifficulty
  status: 'active' | 'suspended'
  joinedAt: string
  interests: SubjectCategory[]
}): Student {
  return {
    id: params.userId,
    studentCode: params.studentCode,
    name: params.fullName,
    email: params.email,
    department: params.department,
    academicYear: params.academicYear,
    interests: params.interests,
    preferredDifficulty: params.preferredDifficulty,
    status: params.status,
    joinedAt: params.joinedAt.slice(0, 10),
  }
}

export function mapReadingListRows(
  lists: Database['public']['Tables']['reading_lists']['Row'][],
  items: Database['public']['Tables']['reading_list_items']['Row'][],
  bookUuidToKey: Map<string, string>,
): ReadingList[] {
  const itemsByList = new Map<string, string[]>()
  for (const item of [...items].sort((a, b) => a.position - b.position)) {
    const arr = itemsByList.get(item.reading_list_id) ?? []
    arr.push(bookUuidToKey.get(item.book_id) ?? item.book_id)
    itemsByList.set(item.reading_list_id, arr)
  }

  return lists.map((list) => ({
    id: list.id,
    studentId: list.student_id,
    name: list.name,
    description: list.description,
    bookIds: itemsByList.get(list.id) ?? [],
    updatedAt: list.updated_at.slice(0, 10),
  }))
}
