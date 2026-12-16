import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Camera, KeyRound, LogOut, RotateCcw, ShieldCheck, UserCog } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Badge, Button, Card, ConfirmDialog, Input, Select, ThemeToggle } from '@/components/ui'
import { isSupabaseConfigured } from '@/config/env'
import { useAuthStore } from '@/stores/useAuthStore'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'

/**
 * Page 32 — Dedicated Library Staff profile (name, employee ID, designation, email,
 * profile photo, secure logout) and global circulation policies.
 */
export function AdminSettingsPage() {
  const navigate = useNavigate()
  const supabaseReady = isSupabaseConfigured()
  const authUser = useAuthStore((state) => state.user)
  const authProfile = useAuthStore((state) => state.profile)
  const authRole = useAuthStore((state) => state.role)
  const librarianProfile = useAuthStore((state) => state.librarianProfile)
  const updateLibrarianProfile = useAuthStore((state) => state.updateLibrarianProfile)
  const uploadAvatarPhoto = useAuthStore((state) => state.uploadAvatarPhoto)
  const updatePassword = useAuthStore((state) => state.updatePassword)
  const signOut = useAuthStore((state) => state.signOut)

  const settings = useLibraryStore((state) => state.settings)
  const layout = useLibraryStore((state) => state.layout)
  const updateSettings = useLibraryStore((state) => state.updateSettings)
  const resetDemoData = useLibraryStore((state) => state.resetDemoData)
  const clearUserSessionData = useLibraryStore((state) => state.clearUserSessionData)
  const pushToast = useToastStore((state) => state.push)

  const [fullNameDraft, setFullNameDraft] = useState<string | null>(null)
  const [staffTitleDraft, setStaffTitleDraft] = useState<string | null>(null)
  const [deskLocationDraft, setDeskLocationDraft] = useState<string | null>(null)
  const [savingProfile, setSavingProfile] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [updatingPassword, setUpdatingPassword] = useState(false)

  const [libraryNameDraft, setLibraryNameDraft] = useState<string | null>(null)
  const [openingHoursDraft, setOpeningHoursDraft] = useState<string | null>(null)
  const [defaultLoanDaysDraft, setDefaultLoanDaysDraft] = useState<number | null>(null)
  const [maxBorrowLimitDraft, setMaxBorrowLimitDraft] = useState<number | null>(null)
  const [maxReservationsLimitDraft, setMaxReservationsLimitDraft] = useState<number | null>(null)
  const [dailyOverdueFineInrDraft, setDailyOverdueFineInrDraft] = useState<number | null>(null)
  const [defaultStartNodeIdDraft, setDefaultStartNodeIdDraft] = useState<string | null>(null)
  const [qrPrefixDraft, setQrPrefixDraft] = useState<string | null>(null)
  const [resetOpen, setResetOpen] = useState(false)

  const fullName = fullNameDraft ?? authProfile?.full_name ?? 'Library Administrator'
  const staffTitle = staffTitleDraft ?? librarianProfile?.title ?? 'Chief Librarian'
  const deskLocation =
    deskLocationDraft ?? librarianProfile?.desk_location ?? 'Main Circulation Desk'

  const libraryName = libraryNameDraft ?? settings.libraryName
  const openingHours = openingHoursDraft ?? settings.openingHours
  const defaultLoanDays = defaultLoanDaysDraft ?? settings.defaultLoanDays
  const maxBorrowLimit = maxBorrowLimitDraft ?? Math.min(settings.maxBorrowLimit || 3, 3)
  const maxReservationsLimit = maxReservationsLimitDraft ?? settings.maxReservationsLimit
  const dailyOverdueFineInr = dailyOverdueFineInrDraft ?? settings.dailyOverdueFineInr ?? 0
  const defaultStartNodeId = defaultStartNodeIdDraft ?? settings.defaultStartNodeId
  const qrPrefix = qrPrefixDraft ?? settings.qrPrefix

  const checkpoints = layout.nodes.filter((n) => n.isCheckpoint)

  const handleSaveProfile = async (event: FormEvent) => {
    event.preventDefault()
    if (!fullName.trim()) return

    if (!supabaseReady) {
      pushToast({
        title: 'Profile preview updated',
        description: 'Live librarian profile persistence activates with Supabase Auth.',
        tone: 'info',
      })
      return
    }

    setSavingProfile(true)
    const res = await updateLibrarianProfile({
      fullName: fullName.trim(),
      title: staffTitle.trim() || 'Library Staff',
      deskLocation: deskLocation.trim() || 'Main Circulation Desk',
    })
    setSavingProfile(false)

    pushToast({
      title: res.ok ? 'Librarian profile saved' : 'Profile update failed',
      description: res.ok
        ? 'Your staff display name, title, and desk assignment are updated.'
        : (res.error ?? 'Could not save librarian profile.'),
      tone: res.ok ? 'success' : 'error',
    })
  }

  const handlePasswordChange = async (event: FormEvent) => {
    event.preventDefault()
    if (newPassword.length < 8) {
      pushToast({
        title: 'Password too short',
        description: 'Minimum 8 characters required.',
        tone: 'error',
      })
      return
    }
    if (newPassword !== confirmPassword) {
      pushToast({
        title: 'Passwords do not match',
        description: 'Re-enter the matching confirmation password.',
        tone: 'error',
      })
      return
    }
    setUpdatingPassword(true)
    const res = await updatePassword(newPassword)
    setUpdatingPassword(false)
    if (!res.ok) {
      pushToast({
        title: 'Password update failed',
        description: res.error ?? 'Unable to update credentials.',
        tone: 'error',
      })
      return
    }
    setNewPassword('')
    setConfirmPassword('')
    pushToast({
      title: 'Password updated',
      description: 'Your librarian account password was updated securely.',
      tone: 'success',
    })
  }

  const handleSaveSettings = (event: FormEvent) => {
    event.preventDefault()
    const safeMaxBorrow = Math.max(1, Math.min(3, maxBorrowLimit))
    const safeLoanDays = Math.max(1, Math.min(60, defaultLoanDays))
    updateSettings({
      libraryName: libraryName.trim() || settings.libraryName,
      openingHours: openingHours.trim() || settings.openingHours,
      defaultLoanDays: safeLoanDays,
      maxBorrowLimit: safeMaxBorrow,
      maxReservationsLimit,
      dailyOverdueFineInr: Math.max(0, dailyOverdueFineInr),
      defaultStartNodeId,
      qrPrefix: qrPrefix.trim() || 'INTELLISHELF:',
    })
    pushToast({
      title: 'Library policies saved',
      description: `${safeLoanDays}-day loan period, max ${safeMaxBorrow} active books, ₹${Math.max(0, dailyOverdueFineInr)}/day fine.`,
      tone: 'success',
    })
  }

  const handleAvatarChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    event.target.value = ''
    if (!supabaseReady) {
      pushToast({
        title: 'Photo upload requires Supabase Storage',
        description: 'Sign in with a live Supabase staff account to persist avatar photos.',
        tone: 'info',
      })
      return
    }
    setUploadingPhoto(true)
    const res = await uploadAvatarPhoto(file)
    setUploadingPhoto(false)
    pushToast({
      title: res.ok ? 'Profile photo updated' : 'Upload failed',
      description: res.ok
        ? 'Your library staff avatar is now updated across the portal.'
        : (res.error ?? 'Could not upload avatar.'),
      tone: res.ok ? 'success' : 'error',
    })
  }

  const handleStaffLogout = async () => {
    clearUserSessionData()
    await signOut()
    navigate('/admin/login', { replace: true })
  }

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="teal">Staff Profile & Circulation Governance</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
          Librarian Profile & Settings
        </h1>
        <p className="text-sm text-[var(--is-text-muted)]">
          Manage your verified librarian identity and institutional borrowing rules enforced at the
          PostgreSQL database level.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Librarian Profile + Library Policies */}
        <div className="space-y-6 lg:col-span-7">
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UserCog className="h-4 w-4 text-brand-teal" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-[var(--is-text)]">
                  Library Staff Profile
                </h2>
              </div>
              <Badge variant="success">
                <ShieldCheck className="mr-1 h-3 w-3" aria-hidden="true" />
                <span>{authRole ?? 'librarian'} · Verified</span>
              </Badge>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-3.5">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#D4A64F]/50 bg-[#0B3528] font-display text-base font-bold text-[#E1B86A]">
                  {authProfile?.avatar_url ? (
                    <img
                      src={authProfile.avatar_url}
                      alt={fullName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    fullName.slice(0, 1).toUpperCase()
                  )}
                </span>
                <div>
                  <p className="font-display text-sm font-bold text-[var(--is-text)]">{fullName}</p>
                  <p className="text-xs text-[var(--is-text-muted)]">
                    {staffTitle} · ID: {librarianProfile?.staff_code ?? 'LIB-ADMIN-01'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--is-text)] hover:border-[#D4A64F]">
                  <Camera className="h-3.5 w-3.5 text-brand-teal" aria-hidden="true" />
                  <span>{uploadingPhoto ? 'Uploading...' : 'Upload Photo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => void handleAvatarChange(e)}
                    className="sr-only"
                    disabled={uploadingPhoto}
                  />
                </label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void handleStaffLogout()}
                >
                  <LogOut className="h-3.5 w-3.5 text-brand-error" aria-hidden="true" />
                  <span>Logout</span>
                </Button>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Staff Full Name"
                  value={fullName}
                  onChange={(e) => setFullNameDraft(e.target.value)}
                  required
                />
                <Input
                  label="Employee ID"
                  value={librarianProfile?.staff_code ?? 'LIB-ADMIN-01'}
                  disabled
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Institutional Email"
                  value={authProfile?.email ?? authUser?.email ?? 'librarian@intellishelf.edu'}
                  disabled
                />
                <Input
                  label="Designation"
                  value={staffTitle}
                  onChange={(e) => setStaffTitleDraft(e.target.value)}
                  placeholder="Head Librarian"
                />
              </div>
              <Input
                label="Assigned Circulation Desk"
                value={deskLocation}
                onChange={(e) => setDeskLocationDraft(e.target.value)}
                placeholder="Main Circulation Desk"
              />
              <Button type="submit" variant="secondary" disabled={savingProfile}>
                {savingProfile ? 'Saving Profile...' : 'Save Staff Profile'}
              </Button>
            </form>
          </Card>

          <Card className="space-y-4">
            <h2 className="font-display text-base font-bold text-[var(--is-text)]">
              Library Circulation & Navigation Policies
            </h2>
            <form onSubmit={handleSaveSettings} className="space-y-4">
              <Input
                label="Library Name"
                value={libraryName}
                onChange={(e) => setLibraryNameDraft(e.target.value)}
              />
              <Input
                label="Opening Hours"
                value={openingHours}
                onChange={(e) => setOpeningHoursDraft(e.target.value)}
              />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Input
                  label="Loan Period (Days)"
                  type="number"
                  min={1}
                  max={60}
                  value={defaultLoanDays}
                  onChange={(e) => setDefaultLoanDaysDraft(Number(e.target.value))}
                />
                <Input
                  label="Max Active Books"
                  type="number"
                  min={1}
                  max={3}
                  value={maxBorrowLimit}
                  onChange={(e) =>
                    setMaxBorrowLimitDraft(Math.min(3, Math.max(1, Number(e.target.value))))
                  }
                />
                <Input
                  label="Daily Fine (₹)"
                  type="number"
                  min={0}
                  max={500}
                  value={dailyOverdueFineInr}
                  onChange={(e) => setDailyOverdueFineInrDraft(Math.max(0, Number(e.target.value)))}
                />
                <Input
                  label="Max Reservations"
                  type="number"
                  min={1}
                  max={10}
                  value={maxReservationsLimit}
                  onChange={(e) => setMaxReservationsLimitDraft(Number(e.target.value))}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Default Starting Node"
                  value={defaultStartNodeId}
                  onChange={(e) => setDefaultStartNodeIdDraft(e.target.value)}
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
                  onChange={(e) => setQrPrefixDraft(e.target.value)}
                />
              </div>

              <Button type="submit" variant="primary">
                Save Library Policies
              </Button>
            </form>
          </Card>
        </div>

        {/* Right Column: Security & Appearance */}
        <div className="space-y-4 lg:col-span-5">
          {supabaseReady ? (
            <Card className="space-y-4">
              <div className="flex items-center gap-2">
                <KeyRound
                  className="h-4 w-4 text-brand-blue dark:text-[#E1B86A]"
                  aria-hidden="true"
                />
                <h2 className="font-display text-base font-bold text-[var(--is-text)]">
                  Account Password Security
                </h2>
              </div>
              <form onSubmit={handlePasswordChange} className="space-y-3">
                <Input
                  label="New Password"
                  type="password"
                  placeholder="Minimum 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
                <Input
                  label="Confirm Password"
                  type="password"
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
                <Button type="submit" variant="outline" size="sm" disabled={updatingPassword}>
                  {updatingPassword ? 'Updating...' : 'Update Password'}
                </Button>
              </form>
            </Card>
          ) : null}

          <Card className="space-y-4">
            <h2 className="font-display text-base font-bold text-[var(--is-text)]">Appearance</h2>
            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--is-text)]">Theme Preference</span>
              <ThemeToggle />
            </div>
          </Card>

          {!supabaseReady ? (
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
          ) : null}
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
