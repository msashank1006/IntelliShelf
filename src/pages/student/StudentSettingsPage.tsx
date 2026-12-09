import { useState } from 'react'
import { CheckCircle2, RotateCcw } from 'lucide-react'
import { Badge, Button, Card, ConfirmDialog, Input, Select, ThemeToggle } from '@/components/ui'
import { ALL_SUBJECTS } from '@/data/books'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'
import type { BookDifficulty, SubjectCategory } from '@/types/library'

/**
 * Page 21 — Student demonstration profile, reading preferences, accessibility, navigation, and reset.
 */
export function StudentSettingsPage() {
  const students = useLibraryStore((state) => state.students)
  const activeStudentId = useLibraryStore((state) => state.activeStudentId)
  const settings = useLibraryStore((state) => state.settings)
  const updateStudentProfile = useLibraryStore((state) => state.updateStudentProfile)
  const updateSettings = useLibraryStore((state) => state.updateSettings)
  const resetDemoData = useLibraryStore((state) => state.resetDemoData)
  const pushToast = useToastStore((state) => state.push)

  const student = students.find((s) => s.id === activeStudentId) ?? students[0]
  const [name, setName] = useState(student?.name ?? 'Student Member')
  const [department, setDepartment] = useState(
    student?.department ?? 'Computer Science & Engineering',
  )
  const [academicYear, setAcademicYear] = useState(student?.academicYear ?? '2nd Year')
  const [difficulty, setDifficulty] = useState<BookDifficulty>(
    student?.preferredDifficulty ?? 'Intermediate',
  )
  const [interests, setInterests] = useState<SubjectCategory[]>(
    student?.interests ?? ['Programming', 'Algorithms'],
  )
  const [resetOpen, setResetOpen] = useState(false)

  const toggleInterest = (subject: SubjectCategory) => {
    setInterests((prev) =>
      prev.includes(subject) ? prev.filter((item) => item !== subject) : [...prev, subject],
    )
  }

  const handleSave = () => {
    if (!student) return
    updateStudentProfile(student.id, {
      name: name.trim() || student.name,
      department,
      academicYear,
      preferredDifficulty: difficulty,
      interests: interests.length > 0 ? interests : ['Programming'],
    })
    pushToast({
      title: 'Profile preferences updated',
      description: 'Recommendations now reflect your updated interests.',
      tone: 'success',
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="neutral">Demonstration Profile</Badge>
        <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
          Profile & Settings
        </h1>
        <p className="text-sm text-[var(--is-text-muted)]">
          Configure demonstration academic preferences, theme, and accessible navigation defaults.
          No sensitive personal credentials are stored locally.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="space-y-4 lg:col-span-7">
          <h2 className="font-display text-base font-bold text-[var(--is-text)]">
            Student Academic Profile
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Display Name" value={name} onChange={(e) => setName(e.target.value)} />
            <Input label="Student Code" value={student.studentCode} disabled />
            <Select
              label="Department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            >
              <option value="Computer Science & Engineering">Computer Science & Engineering</option>
              <option value="Artificial Intelligence & Data Science">AI & Data Science</option>
              <option value="Information Technology">Information Technology</option>
              <option value="Electronics & Communication">Electronics & Communication</option>
            </Select>
            <Select
              label="Academic Year"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
            >
              <option value="1st Year">1st Year</option>
              <option value="2nd Year">2nd Year</option>
              <option value="3rd Year">3rd Year</option>
              <option value="4th Year">4th Year</option>
            </Select>
          </div>

          <Select
            label="Preferred Reading Difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as BookDifficulty)}
          >
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </Select>

          <div className="space-y-2">
            <label className="text-sm font-medium text-[var(--is-text)]">Subject Interests</label>
            <div className="flex flex-wrap gap-2">
              {ALL_SUBJECTS.map((sub) => {
                const active = interests.includes(sub)
                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => toggleInterest(sub)}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-medium ${
                      active
                        ? 'border-brand-blue bg-brand-blue text-white'
                        : 'border-[var(--is-border)] bg-[var(--is-surface-muted)] text-[var(--is-text-secondary)]'
                    }`}
                  >
                    {active ? <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> : null}
                    <span>{sub}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <Button variant="primary" onClick={handleSave}>
            Save Profile Preferences
          </Button>
        </Card>

        <div className="space-y-4 lg:col-span-5">
          <Card className="space-y-4">
            <h2 className="font-display text-base font-bold text-[var(--is-text)]">
              Appearance & Navigation
            </h2>
            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--is-text)]">Color Theme</span>
              <ThemeToggle />
            </div>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--is-border)] px-3 py-2.5 text-xs font-medium text-[var(--is-text)]">
              <span>Prefer accessible elevator routes by default</span>
              <input
                type="checkbox"
                checked={settings.accessibleRouteDefault}
                onChange={(e) => updateSettings({ accessibleRouteDefault: e.target.checked })}
              />
            </label>
          </Card>

          <Card className="space-y-3 border-brand-warning/35">
            <h2 className="font-display text-base font-bold text-[var(--is-text)]">
              Reset Demonstration Data
            </h2>
            <p className="text-xs text-[var(--is-text-muted)]">
              Restore all demonstration books, copies, favorites, reservations, layouts, and loans
              to initial defaults.
            </p>
            <Button variant="outline" size="sm" onClick={() => setResetOpen(true)}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Demo Data</span>
            </Button>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        title="Reset all demonstration data?"
        description="This resets local edits to books, physical copies, reservations, layout racks, and favorites back to the initial demonstration seed."
        confirmLabel="Reset Defaults"
        destructive
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          resetDemoData()
          setResetOpen(false)
          pushToast({
            title: 'Demonstration data restored',
            description: 'All catalog, layout, and portal states have been reset.',
            tone: 'info',
          })
        }}
      />
    </div>
  )
}
