import { z } from 'zod'
import type { QRPayload } from '@/types/library'

const bookQrSchema = z.object({
  v: z.literal(1),
  type: z.literal('book'),
  copyId: z.string().min(1).max(64),
  bookId: z.string().min(1).max(64),
  accessionNumber: z.string().min(1).max(64),
})

const locationQrSchema = z.object({
  v: z.literal(1),
  type: z.literal('location'),
  nodeId: z.string().min(1).max(64),
  floorId: z.string().min(1).max(64),
  label: z.string().min(1).max(120),
})

const rackQrSchema = z.object({
  v: z.literal(1),
  type: z.literal('rack'),
  rackId: z.string().min(1).max(64),
  floorId: z.string().min(1).max(64),
  code: z.string().min(1).max(24),
})

export const qrPayloadSchema = z.discriminatedUnion('type', [
  bookQrSchema,
  locationQrSchema,
  rackQrSchema,
])

/**
 * Serializes a validated IntelliShelf QR payload to a compact prefixed JSON string.
 */
export function encodeQRPayload(payload: QRPayload, prefix = 'INTELLISHELF:'): string {
  const validated = qrPayloadSchema.parse(payload)
  return `${prefix}${JSON.stringify(validated)}`
}

export type DecodeQRResult = { ok: true; payload: QRPayload } | { ok: false; error: string }

/**
 * Safely parses and validates raw scanned QR text without executing arbitrary strings.
 */
export function decodeQRPayload(raw: string): DecodeQRResult {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { ok: false, error: 'QR code input is empty.' }
  }

  // Reject unsafe URLs or scripts immediately
  if (/^(javascript|data|vbscript):/i.test(trimmed)) {
    return { ok: false, error: 'Unsupported or unsafe QR content rejected.' }
  }

  const normalized = trimmed.startsWith('INTELLISHELF:')
    ? trimmed.slice('INTELLISHELF:'.length)
    : trimmed

  try {
    const parsedJson: unknown = JSON.parse(normalized)
    const validated = qrPayloadSchema.safeParse(parsedJson)
    if (!validated.success) {
      return {
        ok: false,
        error: 'QR code does not match a valid IntelliShelf book, rack, or checkpoint schema.',
      }
    }
    return { ok: true, payload: validated.data }
  } catch {
    return {
      ok: false,
      error: 'Unrecognized QR format. Expected an IntelliShelf versioned QR payload.',
    }
  }
}
