import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { Camera, CameraOff, Compass, FileUp, MapPin, QrCode, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Badge, Button, Card, Input } from '@/components/ui'
import { decodeQRPayload } from '@/features/qr/qrCodec'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'
import type { QRPayload } from '@/types/library'

export interface QuickQRScannerModalProps {
  open: boolean
  onClose: () => void
}

/**
 * Read-only QR scanner embedded inside Explore Books so students can jump directly
 * from a Book, Rack, or Location QR code into book details or 3D shelf navigation.
 */
export function QuickQRScannerModal({ open, onClose }: QuickQRScannerModalProps) {
  const navigate = useNavigate()
  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const layout = useLibraryStore((state) => state.layout)
  const setStartNodeId = useLibraryStore((state) => state.setStartNodeId)
  const setNavigationTarget = useLibraryStore((state) => state.setNavigationTarget)
  const recordQRScan = useLibraryStore((state) => state.recordQRScan)
  const pushToast = useToastStore((state) => state.push)

  const scannerRef = useRef<Html5Qrcode | null>(null)
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [manualInput, setManualInput] = useState('')
  const [decoded, setDecoded] = useState<QRPayload | null>(null)
  const [scanError, setScanError] = useState<string | null>(null)

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop()
        }
        scannerRef.current.clear()
      } catch {
        // Ignore teardown errors
      }
      scannerRef.current = null
    }
    setCameraActive(false)
  }

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        try {
          if (scannerRef.current.isScanning) {
            void scannerRef.current.stop()
          }
          scannerRef.current.clear()
        } catch {
          // Ignore teardown errors
        }
        scannerRef.current = null
      }
    }
  }, [])

  if (!open) return null

  const processQrText = (raw: string) => {
    const res = decodeQRPayload(raw)
    if (!res.ok) {
      setScanError(res.error)
      setDecoded(null)
      recordQRScan({ raw, type: 'invalid', summary: res.error })
      return
    }
    setScanError(null)
    setDecoded(res.payload)

    if (res.payload.type === 'book') {
      const bookPayload = res.payload
      const bk = books.find((b) => b.id === bookPayload.bookId)
      recordQRScan({
        raw,
        type: 'book',
        summary: `Explore QR: ${bk?.title ?? bookPayload.accessionNumber}`,
      })
      pushToast({
        title: 'Book QR decoded',
        description: bk?.title ?? bookPayload.accessionNumber,
        tone: 'success',
      })
    } else if (res.payload.type === 'location') {
      setStartNodeId(res.payload.nodeId)
      recordQRScan({
        raw,
        type: 'location',
        summary: `Checkpoint set: ${res.payload.label}`,
      })
      pushToast({
        title: 'Starting checkpoint updated',
        description: res.payload.label,
        tone: 'success',
      })
    } else {
      recordQRScan({
        raw,
        type: 'rack',
        summary: `Rack ${res.payload.code}`,
      })
      pushToast({
        title: 'Rack QR decoded',
        description: `Rack ${res.payload.code}`,
        tone: 'info',
      })
    }
  }

  const handleStartCamera = async () => {
    setCameraError(null)
    try {
      const devices = await Html5Qrcode.getCameras()
      if (devices.length === 0) {
        setCameraError('No camera detected. Upload a QR image or paste a QR payload.')
        return
      }
      const qr = new Html5Qrcode('explore-qr-viewport')
      scannerRef.current = qr
      await qr.start(
        devices[0].id,
        { fps: 10, qrbox: { width: 200, height: 200 } },
        (text) => {
          processQrText(text)
          void stopCamera()
        },
        () => {},
      )
      setCameraActive(true)
    } catch (err) {
      setCameraError(err instanceof Error ? err.message : 'Unable to access camera.')
      await stopCamera()
    }
  }

  const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const helper = new Html5Qrcode('explore-qr-file-helper')
      const text = await helper.scanFile(file, true)
      helper.clear()
      processQrText(text)
    } catch {
      setScanError('Could not read a valid IntelliShelf QR code from that image.')
    }
    event.target.value = ''
  }

  const handleManualSubmit = (event: FormEvent) => {
    event.preventDefault()
    processQrText(manualInput)
  }

  const matchedBook = decoded?.type === 'book' ? books.find((b) => b.id === decoded.bookId) : null
  const matchedCopy = decoded?.type === 'book' ? copies.find((c) => c.id === decoded.copyId) : null
  const matchedRack =
    decoded?.type === 'rack'
      ? layout.racks.find((r) => r.id === decoded.rackId)
      : matchedCopy?.rackId
        ? layout.racks.find((r) => r.id === matchedCopy.rackId)
        : null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Scan Book or Shelf QR"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
    >
      <Card className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto p-6">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--is-border)] pb-3">
          <div>
            <Badge variant="teal">Read-Only QR Wayfinding</Badge>
            <h2 className="mt-1.5 font-display text-lg font-bold text-[var(--is-text)]">
              Scan Book, Rack, or Location QR
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close QR scanner"
            onClick={() => {
              void stopCamera()
              onClose()
            }}
            className="cursor-pointer rounded-lg p-1.5 text-[var(--is-text-muted)] hover:bg-[var(--is-surface-muted)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="relative flex min-h-44 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-[var(--is-border-strong)] bg-slate-950/90 p-4 text-center text-white">
          <div id="explore-qr-viewport" className="w-full" />
          {!cameraActive ? (
            <div className="pointer-events-none flex flex-col items-center gap-2 text-xs text-slate-300">
              <QrCode className="h-8 w-8 text-[#E1B86A]" aria-hidden="true" />
              <span>Camera standby — start camera, upload image, or paste QR payload</span>
            </div>
          ) : null}
        </div>
        <div id="explore-qr-file-helper" className="hidden" />
        {cameraError ? <p className="text-xs text-brand-error">{cameraError}</p> : null}

        <div className="flex flex-wrap gap-2">
          {!cameraActive ? (
            <Button size="sm" variant="primary" onClick={handleStartCamera}>
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Start Camera</span>
            </Button>
          ) : (
            <Button size="sm" variant="secondary" onClick={() => void stopCamera()}>
              <CameraOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Stop Camera</span>
            </Button>
          )}
          <label className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] px-3 py-1.5 text-xs font-semibold text-[var(--is-text)] hover:border-brand-blue">
            <FileUp
              className="h-3.5 w-3.5 text-brand-blue dark:text-[#E1B86A]"
              aria-hidden="true"
            />
            <span>Upload QR Image</span>
            <input type="file" accept="image/*" onChange={handleFileUpload} className="sr-only" />
          </label>
        </div>

        <form onSubmit={handleManualSubmit} className="flex gap-2">
          <Input
            placeholder="Paste IntelliShelf QR payload..."
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            aria-label="Paste QR payload"
          />
          <Button type="submit" variant="outline">
            Verify
          </Button>
        </form>

        {scanError ? <p className="text-xs font-medium text-brand-error">{scanError}</p> : null}

        {decoded?.type === 'book' && matchedBook ? (
          <div className="space-y-3 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-3.5 text-xs">
            <p className="font-display text-sm font-bold text-[var(--is-text)]">
              {matchedBook.title}
            </p>
            <p className="text-[var(--is-text-muted)]">
              Copy: {matchedCopy?.accessionNumber ?? decoded.accessionNumber} ·{' '}
              {matchedRack ? `Rack ${matchedRack.code}` : 'Shelf assigned'}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  onClose()
                  navigate(`/books/${matchedBook.id}`)
                }}
              >
                Open Book Details
              </Button>
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  setNavigationTarget(matchedBook.id, matchedCopy?.id ?? null)
                  onClose()
                  navigate(`/navigate?bookId=${matchedBook.id}`)
                }}
              >
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                <span>3D Shelf Route</span>
              </Button>
            </div>
          </div>
        ) : null}

        {decoded?.type === 'location' ? (
          <div className="space-y-2 rounded-xl border border-brand-teal/35 bg-brand-teal/10 p-3.5 text-xs">
            <p className="flex items-center gap-1.5 font-semibold text-[var(--is-text)]">
              <MapPin className="h-4 w-4 text-brand-teal" aria-hidden="true" />
              <span>Checkpoint confirmed: {decoded.label}</span>
            </p>
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                onClose()
                navigate('/navigate')
              }}
            >
              Open 3D Navigation
            </Button>
          </div>
        ) : null}

        {decoded?.type === 'rack' ? (
          <div className="space-y-2 rounded-xl border border-brand-blue/35 bg-brand-blue/10 p-3.5 text-xs">
            <p className="font-semibold text-[var(--is-text)]">
              Rack {decoded.code} ({decoded.floorId})
            </p>
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                onClose()
                navigate(`/navigate?rackId=${decoded.rackId}`)
              }}
            >
              Navigate to Rack {decoded.code}
            </Button>
          </div>
        ) : null}
      </Card>
    </div>
  )
}
