import { useEffect, useMemo, useState } from 'react'
import { Download, Printer, QrCode } from 'lucide-react'
import QRCode from 'qrcode'
import { useSearchParams } from 'react-router-dom'
import { Badge, Button, Card, Select } from '@/components/ui'
import { encodeQRPayload } from '@/features/qr/qrCodec'
import { useLibraryStore } from '@/stores/useLibraryStore'
import type { QRPayload } from '@/types/library'

/**
 * Page 28 — Versioned QR Code Generator for physical book copies, racks, entrances, and checkpoints.
 */
export function QRGeneratorPage() {
  const [searchParams] = useSearchParams()
  const books = useLibraryStore((state) => state.books)
  const copies = useLibraryStore((state) => state.copies)
  const layout = useLibraryStore((state) => state.layout)
  const settings = useLibraryStore((state) => state.settings)

  const [targetKind, setTargetKind] = useState<'book' | 'rack' | 'location'>('book')
  const [selectedCopyId, setSelectedCopyId] = useState(
    () => searchParams.get('copyId') || copies[0]?.id || '',
  )
  const [selectedRackId, setSelectedRackId] = useState(layout.racks[0]?.id ?? '')
  const [selectedNodeId, setSelectedNodeId] = useState('node-f1-entrance')
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [batchPreview, setBatchPreview] = useState<Array<{ label: string; url: string }>>([])

  const checkpoints = useMemo(() => layout.nodes.filter((n) => n.isCheckpoint), [layout.nodes])

  const activePayload = useMemo<QRPayload>(() => {
    if (targetKind === 'book') {
      const copy = copies.find((c) => c.id === selectedCopyId) ?? copies[0]
      return {
        v: 1,
        type: 'book',
        copyId: copy.id,
        bookId: copy.bookId,
        accessionNumber: copy.accessionNumber,
      }
    }
    if (targetKind === 'rack') {
      const rack = layout.racks.find((r) => r.id === selectedRackId) ?? layout.racks[0]
      return {
        v: 1,
        type: 'rack',
        rackId: rack.id,
        floorId: rack.floorId,
        code: rack.code,
      }
    }
    const node = checkpoints.find((n) => n.id === selectedNodeId) ?? checkpoints[0]
    return {
      v: 1,
      type: 'location',
      nodeId: node.id,
      floorId: node.floorId,
      label: node.label,
    }
  }, [
    targetKind,
    copies,
    selectedCopyId,
    layout.racks,
    selectedRackId,
    checkpoints,
    selectedNodeId,
  ])

  const encodedString = useMemo(
    () => encodeQRPayload(activePayload, settings.qrPrefix),
    [activePayload, settings.qrPrefix],
  )

  const humanSummary = useMemo(() => {
    if (activePayload.type === 'book') {
      const bk = books.find((b) => b.id === activePayload.bookId)
      return `${bk?.title ?? activePayload.bookId} (${activePayload.accessionNumber})`
    }
    if (activePayload.type === 'rack') {
      return `Rack ${activePayload.code} · ${activePayload.floorId}`
    }
    return `Location Checkpoint · ${activePayload.label}`
  }, [activePayload, books])

  useEffect(() => {
    void QRCode.toDataURL(encodedString, { width: 240, margin: 2 }).then(setQrDataUrl)
  }, [encodedString])

  const handleDownloadPng = () => {
    if (!qrDataUrl) return
    const a = document.createElement('a')
    a.href = qrDataUrl
    a.download = `intellishelf-qr-${activePayload.type}.png`
    a.click()
  }

  const handleGenerateBatch = async () => {
    const sampleCopies = copies.slice(0, 4)
    const items = await Promise.all(
      sampleCopies.map(async (copy) => {
        const str = encodeQRPayload(
          {
            v: 1,
            type: 'book',
            copyId: copy.id,
            bookId: copy.bookId,
            accessionNumber: copy.accessionNumber,
          },
          settings.qrPrefix,
        )
        const url = await QRCode.toDataURL(str, { width: 140, margin: 1 })
        return { label: copy.accessionNumber, url }
      }),
    )
    setBatchPreview(items)
  }

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="blue">Versioned Schema (v1)</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
          QR Code Generator
        </h1>
        <p className="text-sm text-[var(--is-text-muted)]">
          Generate printable PNG labels compatible with the student QR scanner. No sensitive
          personal information is included in QR payloads.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="space-y-4 lg:col-span-6">
          <Select
            label="QR Target Type"
            value={targetKind}
            onChange={(e) => setTargetKind(e.target.value as 'book' | 'rack' | 'location')}
          >
            <option value="book">Physical Book Copy</option>
            <option value="rack">Library Rack</option>
            <option value="location">Entrance / Reception / Checkpoint</option>
          </Select>

          {targetKind === 'book' ? (
            <Select
              label="Select Physical Copy"
              value={selectedCopyId}
              onChange={(e) => setSelectedCopyId(e.target.value)}
            >
              {copies.slice(0, 60).map((copy) => {
                const bk = books.find((b) => b.id === copy.bookId)
                return (
                  <option key={copy.id} value={copy.id}>
                    {copy.accessionNumber} — {bk?.title ?? copy.bookId}
                  </option>
                )
              })}
            </Select>
          ) : null}

          {targetKind === 'rack' ? (
            <Select
              label="Select Library Rack"
              value={selectedRackId}
              onChange={(e) => setSelectedRackId(e.target.value)}
            >
              {layout.racks.map((rack) => (
                <option key={rack.id} value={rack.id}>
                  Rack {rack.code} — {rack.label}
                </option>
              ))}
            </Select>
          ) : null}

          {targetKind === 'location' ? (
            <Select
              label="Select Entrance / Desk / Checkpoint"
              value={selectedNodeId}
              onChange={(e) => setSelectedNodeId(e.target.value)}
            >
              {checkpoints.map((node) => (
                <option key={node.id} value={node.id}>
                  {node.label} ({node.floorId})
                </option>
              ))}
            </Select>
          ) : null}

          <div className="rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-3">
            <span className="text-[11px] font-semibold text-[var(--is-text-muted)] uppercase">
              Validated QR Payload
            </span>
            <p className="mt-1 break-all font-mono text-xs text-[var(--is-text)]">
              {encodedString}
            </p>
          </div>

          <Button variant="outline" size="sm" onClick={handleGenerateBatch}>
            <QrCode className="h-4 w-4" aria-hidden="true" />
            <span>Generate Sample Batch Labels (4 Copies)</span>
          </Button>
        </Card>

        <Card className="flex flex-col items-center justify-center gap-4 text-center lg:col-span-6">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`Generated QR for ${humanSummary}`}
              className="h-56 w-56 rounded-2xl border border-[var(--is-border)] bg-white p-2 shadow-sm"
            />
          ) : null}
          <div>
            <Badge variant="teal">{activePayload.type.toUpperCase()} QR</Badge>
            <p className="mt-1.5 font-display text-sm font-bold text-[var(--is-text)]">
              {humanSummary}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" size="sm" onClick={handleDownloadPng}>
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Download PNG</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>Print Label</span>
            </Button>
          </div>
        </Card>
      </div>

      {batchPreview.length > 0 ? (
        <Card className="space-y-4">
          <h2 className="font-display text-base font-bold text-[var(--is-text)]">
            Batch Label Sheet Preview
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {batchPreview.map((item) => (
              <div
                key={item.label}
                className="flex flex-col items-center gap-2 rounded-xl border border-[var(--is-border)] p-3"
              >
                <img src={item.url} alt={item.label} className="h-28 w-28 rounded bg-white p-1" />
                <span className="font-mono text-xs font-semibold">{item.label}</span>
              </div>
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  )
}
