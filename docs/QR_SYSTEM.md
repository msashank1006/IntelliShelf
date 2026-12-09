# QR Code Identification System

## Versioned Payload Schema (`src/features/qr/qrCodec.ts`)

All QR payloads are prefixed with `INTELLISHELF:` (configurable in Librarian Settings) and validated with Zod:

- **Book Copy (`type: 'book'`):** `{ v: 1, type: 'book', copyId, bookId, accessionNumber }`
- **Location Checkpoint (`type: 'location'`):** `{ v: 1, type: 'location', nodeId, floorId, label }`
- **Rack (`type: 'rack'`):** `{ v: 1, type: 'rack', rackId, floorId, code }`

## Security Guardrails

- Unsafe URI schemes (`javascript:`, `data:`, `vbscript:`) and arbitrary non-schema payloads are rejected by `decodeQRPayload`.
- No sensitive student personal data or credentials are embedded in QR payloads.
- Camera access is only requested when the user explicitly clicks **Start Camera** in `/student/scan`.

## Testing Support

`/student/scan` includes deterministic demonstration Book & Location QR fixtures alongside file-upload (`scanFile`) and manual payload entry, while `/admin/qr` generates downloadable PNG labels compatible with the scanner.
