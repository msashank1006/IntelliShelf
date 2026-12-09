import { describe, expect, it } from 'vitest'
import { decodeQRPayload, encodeQRPayload } from '@/features/qr/qrCodec'

describe('qrCodec', () => {
  it('encodes and decodes valid book and location QR payloads', () => {
    const bookQr = encodeQRPayload({
      v: 1,
      type: 'book',
      copyId: 'copy-0001',
      bookId: 'book-001',
      accessionNumber: 'IS-A1-0001',
    })
    const decodedBook = decodeQRPayload(bookQr)
    expect(decodedBook.ok).toBe(true)
    if (decodedBook.ok && decodedBook.payload.type === 'book') {
      expect(decodedBook.payload.copyId).toBe('copy-0001')
    }

    const locQr = encodeQRPayload({
      v: 1,
      type: 'location',
      nodeId: 'node-f1-reception',
      floorId: 'floor-1',
      label: 'Reception Desk',
    })
    const decodedLoc = decodeQRPayload(locQr)
    expect(decodedLoc.ok).toBe(true)
  })

  it('rejects arbitrary or unsafe QR payloads', () => {
    expect(decodeQRPayload('javascript:alert(1)').ok).toBe(false)
    expect(decodeQRPayload('not-a-valid-qr').ok).toBe(false)
    expect(decodeQRPayload('{"type":"unknown"}').ok).toBe(false)
  })
})
