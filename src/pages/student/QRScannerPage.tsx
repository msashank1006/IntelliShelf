import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import {
  Camera,
  CameraOff,
  Compass,
  FileUp,
  Flashlight,
  MapPin,
  QrCode,
  ShieldAlert,
} from 'lucide-react'
import QRCode from 'qrcode'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Badge, BookCover, Button, Card, ErrorState, Input, Select } from '@/components/ui'
import { getBookAvailability } from '@/features/books/catalogUtils'
import { decodeQRPayload, encodeQRPayload } from '@/features/qr/qrCodec'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'
import type { QRPayload } from '@/types/library'

/**
 * Page 15 — Camera-based, file-upload, and manual QR scanner supporting Book and Location QR codes.
 */
export function QRScannerPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const returnTo = searchParams.get('returnTo')

  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const layout = useLibraryStore((state) => state.layout)
  const qrScanHistory = useLibraryStore((state) => state.qrScanHistory)
  const setStartNodeId = useLibraryStore((state) => state.setStartNodeId)
  const setNavigationTarget = useLibraryStore((state) => state.setNavigationTarget)
  const recordQRScan = useLibraryStore((state) => state.recordQRScan)
  const pushToast = useToastStore((state) => state.push)

  const scannerRef = useRef<Html5Qrcode | null>(null)
  const [cameraActive, setCameraActive] = useState(false)
  const [cameras, setCameras] = useState<Array<{ id: string; label: string }>>([])
  const [selectedCameraId, setSelectedCameraId] = useState('')
  const [torchOn, setTorchOn] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)

  const [manualInput, setManualInput] = useState('')
  const [scanError, setScanError] = useState<string | null>(null)
  const [decodedPayload, setDecodedPayload] = useState<QRPayload | null>(null)

  const [demoBookQrUrl, setDemoBookQrUrl] = useState('')
  const [demoLocationQrUrl, setDemoLocationQrUrl] = useState('')

  const sampleCopy = copies.find((c) => c.status === 'available') ?? copies[0]
  const sampleLocationPayload: QRPayload = {
    v: 1,
    type: 'location',
    nodeId: 'node-f1-reception',
    floorId: 'floor-1',
    label: 'Reception Desk Checkpoint',
  }
  const sampleLocationString = encodeQRPayload(sampleLocationPayload)
  const sampleBookString = sampleCopy?.qrCodeValue ?? ''

  useEffect(() => {
    if (sampleBookString) {
      void QRCode.toDataURL(sampleBookString, { width: 160, margin: 1 }).then(setDemoBookQrUrl)
    }
    void QRCode.toDataURL(sampleLocationString, { width: 160, margin: 1 }).then(
      setDemoLocationQrUrl,
    )
  }, [sampleBookString, sampleLocationString])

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
    setTorchOn(false)
  }

  useEffect(() => {
    return () => {
      void stopCamera()
    }
  }, [])

  const processDecodedText = (raw: string) => {
    const result = decodeQRPayload(raw)
    if (!result.ok) {
      setScanError(result.error)
      setDecodedPayload(null)
      recordQRScan({ raw, type: 'invalid', summary: result.error })
      pushToast({ title: 'Invalid QR code', description: result.error, tone: 'error' })
      return
    }

    setScanError(null)
    setDecodedPayload(result.payload)

    if (result.payload.type === 'book') {
      const payload = result.payload
      const bk = books.find((b) => b.id === payload.bookId)
      recordQRScan({
        raw,
        type: 'book',
        summary: `Book Copy ${payload.accessionNumber} (${bk?.title ?? payload.bookId})`,
      })
      pushToast({
        title: 'Book QR Verified',
        description: `${bk?.title ?? payload.bookId} · ${payload.accessionNumber}`,
        tone: 'success',
      })
    } else if (result.payload.type === 'location') {
      const payload = result.payload
      setStartNodeId(payload.nodeId)
      recordQRScan({
        raw,
        type: 'location',
        summary: `Location checkpoint updated: ${payload.label}`,
      })
      pushToast({
        title: 'Starting Location Updated',
        description: `Navigation start set to ${payload.label}`,
        tone: 'success',
      })
    } else {
      const payload = result.payload
      recordQRScan({
        raw,
        type: 'rack',
        summary: `Rack ${payload.code} (${payload.floorId})`,
      })
      pushToast({
        title: 'Rack QR Verified',
        description: `Identified Rack ${payload.code}`,
        tone: 'info',
      })
    }
  }

  const handleStartCamera = async () => {
    setCameraError(null)
    try {
      const devices = await Html5Qrcode.getCameras()
      if (devices.length === 0) {
        setCameraError(
          'No camera detected on this device. Use image upload or manual/demo QR entry below.',
        )
        return
      }
      setCameras(devices.map((d) => ({ id: d.id, label: d.label || `Camera ${d.id}` })))
      const camId = selectedCameraId || devices[0].id
      setSelectedCameraId(camId)

      const qr = new Html5Qrcode('intellishelf-qr-viewport')
      scannerRef.current = qr
      await qr.start(
        camId,
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          processDecodedText(decodedText)
          void stopCamera()
        },
        () => {},
      )
      setCameraActive(true)
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Camera permission denied or unavailable.'
      setCameraError(
        `${msg} Camera scanning requires HTTPS or localhost permission. Upload a QR image or use demo QR codes below.`,
      )
      await stopCamera()
    }
  }

  const handleToggleTorch = async () => {
    if (!scannerRef.current || !cameraActive) return
    try {
      const next = !torchOn
      await scannerRef.current.applyVideoConstraints({
        advanced: [{ torch: next } as unknown as MediaTrackConstraintSet],
      })
      setTorchOn(next)
    } catch {
      pushToast({
        title: 'Torch unsupported',
        description: 'This browser or camera does not expose flashlight control.',
        tone: 'warning',
      })
    }
  }

  const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const tempScanner = new Html5Qrcode('intellishelf-qr-file-helper')
      const text = await tempScanner.scanFile(file, true)
      tempScanner.clear()
      processDecodedText(text)
    } catch {
      setScanError('Could not detect a valid QR code inside the uploaded image.')
    }
    event.target.value = ''
  }

  const handleManualSubmit = (event: FormEvent) => {
    event.preventDefault()
    processDecodedText(manualInput)
  }

  const matchedCopy =
    decodedPayload?.type === 'book' ? copies.find((c) => c.id === decodedPayload.copyId) : null
  const matchedBook =
    decodedPayload?.type === 'book' ? books.find((b) => b.id === decodedPayload.bookId) : null
  const matchedRack = matchedCopy?.rackId
    ? layout.racks.find((r) => r.id === matchedCopy.rackId)
    : decodedPayload?.type === 'rack'
      ? layout.racks.find((r) => r.id === decodedPayload.rackId)
      : null
  const matchedAvail = matchedBook ? getBookAvailability(matchedBook.id, copies, layout) : null

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="teal">Book & Checkpoint Identification</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
          QR Scanner
        </h1>
        <p className="text-sm text-[var(--is-text-muted)]">
          Scan a Book Copy QR to inspect shelf details, or scan a Location QR to update your 3D
          navigation starting checkpoint. Camera access is requested only when activated and
          requires HTTPS or localhost.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Camera & Upload Controls */}
        <Card className="space-y-4 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[var(--is-text)]">
              Scanner Viewport
            </h2>
            <div className="flex items-center gap-2">
              {!cameraActive ? (
                <Button variant="primary" size="sm" onClick={handleStartCamera}>
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>Start Camera</span>
                </Button>
              ) : (
                <>
                  <Button variant="outline" size="sm" onClick={handleToggleTorch}>
                    <Flashlight className="h-4 w-4" aria-hidden="true" />
                    <span>{torchOn ? 'Torch Off' : 'Torch'}</span>
                  </Button>
                  <Button variant="secondary" size="sm" onClick={stopCamera}>
                    <CameraOff className="h-4 w-4" aria-hidden="true" />
                    <span>Stop Camera</span>
                  </Button>
                </>
              )}
            </div>
          </div>

          {cameras.length > 1 ? (
            <Select
              label="Select Camera"
              value={selectedCameraId}
              onChange={(e) => setSelectedCameraId(e.target.value)}
            >
              {cameras.map((cam) => (
                <option key={cam.id} value={cam.id}>
                  {cam.label}
                </option>
              ))}
            </Select>
          ) : null}

          <div className="relative flex min-h-60 items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-[var(--is-border-strong)] bg-slate-950/90 p-4 text-center text-white">
            <div id="intellishelf-qr-viewport" className="w-full" />
            {!cameraActive ? (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-6">
                <QrCode className="mb-3 h-10 w-10 text-brand-cyan" aria-hidden="true" />
                <p className="font-display text-sm font-semibold">Camera Standby</p>
                <p className="mt-1 max-w-xs text-xs text-slate-300">
                  Click &ldquo;Start Camera&rdquo; to request permission, or upload a QR image /
                  test payload below.
                </p>
              </div>
            ) : null}
          </div>
          <div id="intellishelf-qr-file-helper" className="hidden" />

          {cameraError ? <ErrorState title="Camera notice" description={cameraError} /> : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] px-4 py-2.5 text-xs font-semibold text-[var(--is-text)] hover:border-brand-blue">
              <FileUp className="h-4 w-4 text-brand-blue" aria-hidden="true" />
              <span>Upload QR Image</span>
              <input type="file" accept="image/*" onChange={handleFileUpload} className="sr-only" />
            </label>

            <form onSubmit={handleManualSubmit} className="flex gap-2">
              <Input
                placeholder="Paste QR payload..."
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                aria-label="Manual QR code entry"
              />
              <Button type="submit" variant="outline" size="md">
                Verify
              </Button>
            </form>
          </div>
        </Card>

        {/* Decoded Result & Demonstration QR Test Fixtures */}
        <div className="space-y-4 lg:col-span-6">
          <Card className="space-y-4">
            <h2 className="font-display text-base font-bold text-[var(--is-text)]">Scan Result</h2>

            {scanError ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-brand-error/35 bg-brand-error/10 p-3.5 text-sm text-brand-error">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{scanError}</span>
              </div>
            ) : null}

            {!decodedPayload && !scanError ? (
              <p className="text-sm text-[var(--is-text-muted)]">
                No QR scanned yet in this session. Use one of the demonstration QR codes below to
                test Book or Location scanning immediately.
              </p>
            ) : null}

            {decodedPayload?.type === 'book' && matchedBook && matchedCopy ? (
              <div className="space-y-4 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-4">
                <div className="flex gap-3.5">
                  <BookCover
                    title={matchedBook.title}
                    author={matchedBook.author}
                    subject={matchedBook.subject}
                    coverUrl={matchedBook.coverUrl}
                    motif={matchedBook.coverMotif}
                    accent={matchedBook.coverAccent}
                    secondary={matchedBook.coverSecondary}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <Badge variant="success">Book QR · {matchedCopy.status}</Badge>
                    <h3 className="font-display text-base font-bold text-[var(--is-text)]">
                      {matchedBook.title}
                    </h3>
                    <p className="text-xs text-[var(--is-text-muted)]">
                      Copy: {matchedCopy.accessionNumber} · {matchedAvail?.availableCopies ?? 0}{' '}
                      available
                    </p>
                    <p className="text-xs font-medium text-brand-teal">
                      {matchedRack
                        ? `Rack ${matchedRack.code} · Shelf ${matchedCopy.shelfNumber}`
                        : 'Location unassigned'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link to={`/books/${matchedBook.id}`}>
                    <Button variant="outline" size="sm">
                      Book Details
                    </Button>
                  </Link>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setNavigationTarget(matchedBook.id, matchedCopy.id)
                      navigate(`/navigate?bookId=${matchedBook.id}&copyId=${matchedCopy.id}`)
                    }}
                  >
                    <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Navigate to Shelf</span>
                  </Button>
                </div>
              </div>
            ) : null}

            {decodedPayload?.type === 'location' ? (
              <div className="space-y-3 rounded-xl border border-brand-teal/35 bg-brand-teal/10 p-4">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-brand-teal" aria-hidden="true" />
                  <h3 className="font-display text-sm font-bold text-[var(--is-text)]">
                    Location Checkpoint Confirmed: {decodedPayload.label}
                  </h3>
                </div>
                <p className="text-xs text-[var(--is-text-secondary)]">
                  Your 3D navigation starting position is now set to{' '}
                  <strong>{decodedPayload.label}</strong>.
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate(returnTo || '/navigate')}
                >
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open 3D Navigation from Here</span>
                </Button>
              </div>
            ) : null}

            {decodedPayload?.type === 'rack' ? (
              <div className="space-y-3 rounded-xl border border-brand-blue/35 bg-brand-blue/10 p-4">
                <div className="flex items-center gap-2">
                  <Compass
                    className="h-4 w-4 text-brand-blue dark:text-[#E1B86A]"
                    aria-hidden="true"
                  />
                  <h3 className="font-display text-sm font-bold text-[var(--is-text)]">
                    Rack {decodedPayload.code} Identified
                  </h3>
                </div>
                <p className="text-xs text-[var(--is-text-secondary)]">
                  {matchedRack
                    ? `${matchedRack.label} (${matchedRack.subject})`
                    : `Floor ${decodedPayload.floorId}`}
                </p>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate(`/navigate?rackId=${decodedPayload.rackId}`)}
                >
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Navigate to Rack {decodedPayload.code}</span>
                </Button>
              </div>
            ) : null}
          </Card>

          {/* Quick-Select Start Checkpoint for Simplified 1-Tap QR Navigation */}
          <Card className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-[var(--is-text)]">
                Quick-Set 3D Starting Checkpoint
              </h2>
              <Badge variant="teal">1-Tap Wayfinding</Badge>
            </div>
            <div className="flex flex-wrap gap-2">
              {layout.nodes
                .filter((n) => n.isCheckpoint)
                .slice(0, 4)
                .map((node) => (
                  <Button
                    key={node.id}
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setStartNodeId(node.id)
                      pushToast({
                        title: 'Starting point updated',
                        description: node.label,
                        tone: 'success',
                      })
                      navigate(returnTo || '/navigate')
                    }}
                  >
                    <MapPin className="h-3.5 w-3.5 text-brand-teal" aria-hidden="true" />
                    <span>{node.label}</span>
                  </Button>
                ))}
            </div>
          </Card>

          {/* Demonstration Test QR Codes */}
          <Card className="space-y-4">
            <h2 className="font-display text-sm font-bold text-[var(--is-text)]">
              Demonstration Test QR Codes
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col items-center gap-2 rounded-xl border border-[var(--is-border)] p-3 text-center">
                {demoBookQrUrl ? (
                  <img
                    src={demoBookQrUrl}
                    alt="Demo Book QR"
                    className="h-28 w-28 rounded-lg bg-white p-1"
                  />
                ) : null}
                <p className="text-xs font-semibold text-[var(--is-text)]">
                  Demo Book Copy ({sampleCopy?.accessionNumber})
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => processDecodedText(sampleBookString)}
                >
                  Simulate Book QR Scan
                </Button>
              </div>

              <div className="flex flex-col items-center gap-2 rounded-xl border border-[var(--is-border)] p-3 text-center">
                {demoLocationQrUrl ? (
                  <img
                    src={demoLocationQrUrl}
                    alt="Demo Location Checkpoint QR"
                    className="h-28 w-28 rounded-lg bg-white p-1"
                  />
                ) : null}
                <p className="text-xs font-semibold text-[var(--is-text)]">
                  Demo Location (Reception Desk)
                </p>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => processDecodedText(sampleLocationString)}
                >
                  Simulate Location QR Scan
                </Button>
              </div>
            </div>
          </Card>

          {qrScanHistory.length > 0 ? (
            <Card className="space-y-2.5">
              <h2 className="font-display text-sm font-bold text-[var(--is-text)]">
                Scan History ({qrScanHistory.length})
              </h2>
              <ul className="space-y-1.5 text-xs">
                {qrScanHistory.slice(0, 5).map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between rounded-lg border border-[var(--is-border)] px-3 py-1.5"
                  >
                    <span className="truncate text-[var(--is-text)]">{entry.summary}</span>
                    <span className="ml-2 shrink-0 text-[var(--is-text-muted)]">
                      {entry.scannedAt}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  )
}
