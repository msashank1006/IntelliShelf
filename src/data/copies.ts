import { INITIAL_BOOKS } from '@/data/books'
import { DEFAULT_LIBRARY_LAYOUT } from '@/data/libraryLayout'
import { encodeQRPayload } from '@/features/qr/qrCodec'
import type { BookCopy, CopyCondition, CopyStatus, SubjectCategory } from '@/types/library'

const SUBJECT_TO_RACK_CODE: Record<SubjectCategory, string> = {
  Programming: 'A1',
  'General Reading': 'A1',
  Java: 'A2',
  'Software Engineering': 'A2',
  Python: 'A3',
  'Web Development': 'A3',
  'Data Structures': 'A4',
  Algorithms: 'A4',
  'Operating Systems': 'B1',
  DBMS: 'B2',
  'Computer Networks': 'B3',
  Electronics: 'B4',
  'Artificial Intelligence': 'C1',
  'Machine Learning': 'C2',
  Cybersecurity: 'C3',
  'Cloud Computing': 'C3',
  'Engineering Mathematics': 'C4',
}

const rackByCode = new Map(DEFAULT_LIBRARY_LAYOUT.racks.map((rack) => [rack.code, rack]))

function buildInitialCopies(): BookCopy[] {
  const copies: BookCopy[] = []
  let copyCounter = 1

  INITIAL_BOOKS.forEach((book, bookIdx) => {
    const rackCode = SUBJECT_TO_RACK_CODE[book.subject]
    const rack = rackByCode.get(rackCode) ?? DEFAULT_LIBRARY_LAYOUT.racks[0]
    const copyCount = bookIdx % 3 === 0 ? 3 : 2

    for (let slot = 0; slot < copyCount; slot++) {
      const id = `copy-${String(copyCounter).padStart(4, '0')}`
      const accessionNumber = `IS-${rack.code}-${String(copyCounter).padStart(4, '0')}`
      const shelfNumber = ((bookIdx + slot) % rack.shelfCount) + 1

      // Keep at least one copy available for most books, with realistic borrowed/reserved/maintenance mix
      let status: CopyStatus = 'available'
      if (slot === 1 && bookIdx % 4 === 0) {
        status = 'borrowed'
      } else if (slot === 1 && bookIdx % 7 === 0) {
        status = 'reserved'
      } else if (slot === 2 && bookIdx % 9 === 0) {
        status = 'maintenance'
      } else if (bookIdx === 17 && slot === 0) {
        // Leave one title temporarily without available copies to showcase alternatives + reservations
        status = 'borrowed'
      } else if (bookIdx === 17 && slot === 1) {
        status = 'reserved'
      }

      const condition: CopyCondition =
        status === 'maintenance' ? 'Needs Repair' : slot === 0 ? 'Excellent' : 'Good'

      copies.push({
        id,
        bookId: book.id,
        accessionNumber,
        floorId: rack.floorId,
        sectionId: rack.sectionId,
        rackId: rack.id,
        shelfNumber,
        status,
        condition,
        qrCodeValue: encodeQRPayload({
          v: 1,
          type: 'book',
          copyId: id,
          bookId: book.id,
          accessionNumber,
        }),
      })
      copyCounter++
    }
  })

  return copies
}

export const INITIAL_COPIES: BookCopy[] = buildInitialCopies()
