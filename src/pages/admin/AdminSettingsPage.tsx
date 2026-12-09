import { useState, type FormEvent } from 'react'
import { RotateCcw } from 'lucide-react'
import { Badge, Button, Card, ConfirmDialog, Input, Select, ThemeToggle } from '@/components/ui'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'

/**
 * Page 32 — Librarian global library policies, circulation rules, navigation defaults, and demo reset.
 */
export function AdminSettingsPage() {
  const settings = useLibraryStore((state) => state.settings)
  const layout = useLibraryStore((state) => state.layout)
  const updateSettings = useLibraryStore((state) => state.updateSettings)
  const resetDemoData = useLibraryStore((state) => state.resetDemoData)
  const pushToast = useToastStore((state) => state.push)

  const [libraryName, setLibraryName] = useState(settings.libraryName)
  const [openingHours, setOpeningHours] = useState(settings.openingHours)
  const [defaultLoanDays, setDefaultLoanDays] = useState(settings.defaultLoanDays)
  const [maxBorrowLimit, setMaxBorrowLimit] = useState(settings.maxBorrowLimit)
  const [maxReservationsLimit, setMaxReservationsLimit] = useState(settings.maxReservationsLimit)
  const [defaultStartNodeId, setDefaultStartNodeId] = useState(settings.defaultStartNodeId)
  const [qrPrefix, setQrPrefix] = useState(settings.qrPrefix)
  const [resetOpen, setResetOpen] = useState(false)

  const checkpoints = layout.nodes.filter((n) => n.isCheckpoint)

  const handleSave = (event: FormEvent) => {
    event.preventDefault()
    updateSettings({
      libraryName: libraryName.trim() || settings.libraryName,
      openingHours: openingHours.trim() || settings.openingHours,
      defaultLoanDays,
      maxBorrowLimit,
      maxReservationsLimit,
      defaultStartNodeId,
      qrPrefix: qrPrefix.trim() || 'INTELLISHELF:',
    })
    pushToast({
      title: 'Library settings saved',
      description: 'Borrowing limits, navigation start, and QR rules updated.',
      tone: 'success',
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="neutral">Administration Policies</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
          Librarian Settings
        </h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <form onSubmit={handleSave} className="space-y-4">
            <Input
              label="Library Name"
              value={libraryName}
              onChange={(e) => setLibraryName(e.target.value)}
            />
            <Input
              label="Opening Hours"
              value={openingHours}
              onChange={(e) => setOpeningHours(e.target.value)}
            />
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Default Loan (Days)"
                type="number"
                min={1}
                max={60}
                value={defaultLoanDays}
                onChange={(e) => setDefaultLoanDays(Number(e.target.value))}
              />
              <Input
                label="Max Borrow Limit"
                type="number"
                min={1}
                max={12}
                value={maxBorrowLimit}
                onChange={(e) => setMaxBorrowLimit(Number(e.target.value))}
              />
              <Input
                label="Max Reservations"
                type="number"
                min={1}
                max={10}
                value={maxReservationsLimit}
                onChange={(e) => setMaxReservationsLimit(Number(e.target.value))}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Default Starting Node"
                value={defaultStartNodeId}
                onChange={(e) => setDefaultStartNodeId(e.target.value)}
              >
                {checkpoints.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label}
                  </option>
                ))}
              </Select>
              <Input
                label="QR Payload Prefix"
                value={qrPrefix}
                onChange={(e) => setQrPrefix(e.target.value)}
              />
            </div>

            <Button type="submit" variant="primary">
              Save Library Settings
            </Button>
          </form>
        </Card>

        <div className="space-y-4 lg:col-span-5">
          <Card className="space-y-4">
            <h2 className="font-display text-base font-bold text-[var(--is-text)]">Appearance</h2>
            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--is-text)]">Theme Preference</span>
              <ThemeToggle />
            </div>
          </Card>

          <Card className="space-y-3 border-brand-warning/35">
            <h2 className="font-display text-base font-bold text-[var(--is-text)]">
              Demonstration Data Reset
            </h2>
            <p className="text-xs text-[var(--is-text-muted)]">
              Reset catalog, copies, loans, reservations, layout, and policy settings to defaults.
            </p>
            <Button variant="outline" size="sm" onClick={() => setResetOpen(true)}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset All Demonstration Data</span>
            </Button>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        title="Reset all demonstration data?"
        description="This reverts every local change back to the original IntelliShelf seed state."
        confirmLabel="Reset Data"
        destructive
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          resetDemoData()
          setResetOpen(false)
          pushToast({ title: 'Demonstration state reset', tone: 'info' })
        }}
      />
    </div>
  )
}
