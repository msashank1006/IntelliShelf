import { useMemo, useState, type FormEvent } from 'react'
import { Bell, CalendarClock, CheckCheck, Megaphone, RefreshCw, Send } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, Button, Card, EmptyState, Input, Select } from '@/components/ui'
import { isSupabaseConfigured } from '@/config/env'
import { useAuthStore } from '@/stores/useAuthStore'
import { useLibraryStore } from '@/stores/useLibraryStore'
import { useToastStore } from '@/stores/useToastStore'
import type { NotificationCategory } from '@/types/library'

/**
 * Page 20 — Unified Student & Librarian Notification Center with category filtering,
 * 5-day/1-day/due-date reminder logs, overdue alerts, and admin announcement dispatch.
 */
export function NotificationsPage() {
  const supabaseReady = isSupabaseConfigured()
  const authRole = useAuthStore((state) => state.role)
  const notifications = useLibraryStore((state) => state.notifications)
  const loanReminders = useLibraryStore((state) => state.loanReminders)
  const students = useLibraryStore((state) => state.students)
  const activeStudentId = useLibraryStore((state) => state.activeStudentId)
  const demoRole = useLibraryStore((state) => state.demoRole)
  const markNotificationRead = useLibraryStore((state) => state.markNotificationRead)
  const markAllNotificationsRead = useLibraryStore((state) => state.markAllNotificationsRead)
  const sendAdminAnnouncement = useLibraryStore((state) => state.sendAdminAnnouncement)
  const runReminderProcessor = useLibraryStore((state) => state.runReminderProcessor)
  const pushToast = useToastStore((state) => state.push)

  const isLibrarian = supabaseReady ? authRole === 'librarian' : demoRole === 'librarian'

  const [categoryFilter, setCategoryFilter] = useState<'all' | NotificationCategory>('all')
  const [prefs, setPrefs] = useState({
    reservations: true,
    dueDates: true,
    availability: true,
    announcements: true,
  })

  const [announceTitle, setAnnounceTitle] = useState('')
  const [announceBody, setAnnounceBody] = useState('')
  const [announceTarget, setAnnounceTarget] = useState<string>('all')
  const [sendingAnnounce, setSendingAnnounce] = useState(false)
  const [runningReminders, setRunningReminders] = useState(false)
  const [lastReminderRun, setLastReminderRun] = useState<{
    overdueUpdated: number
    remindersCreated: number
    emailStatus?: string
  } | null>(null)

  const myNotifications = useMemo(
    () => notifications.filter((n) => n.studentId === activeStudentId),
    [notifications, activeStudentId],
  )
  const filteredNotifications = useMemo(
    () =>
      myNotifications.filter((n) =>
        categoryFilter === 'all' ? true : n.category === categoryFilter,
      ),
    [myNotifications, categoryFilter],
  )
  const unreadCount = myNotifications.filter((n) => !n.read).length

  const handleBroadcast = async (event: FormEvent) => {
    event.preventDefault()
    if (!announceTitle.trim() || !announceBody.trim()) return
    setSendingAnnounce(true)
    try {
      const count = await sendAdminAnnouncement(
        announceTitle.trim(),
        announceBody.trim(),
        announceTarget === 'all' ? null : announceTarget,
      )
      setAnnounceTitle('')
      setAnnounceBody('')
      pushToast({
        title: 'Announcement sent',
        description: `Delivered to ${count} student notification center(s).`,
        tone: 'success',
      })
    } catch (err) {
      pushToast({
        title: 'Broadcast failed',
        description: err instanceof Error ? err.message : 'Unable to send announcement.',
        tone: 'error',
      })
    } finally {
      setSendingAnnounce(false)
    }
  }

  const handleRunReminders = async () => {
    setRunningReminders(true)
    try {
      const summary = await runReminderProcessor()
      setLastReminderRun(summary)
      pushToast({
        title: 'Reminder & overdue sync complete',
        description: `${summary.remindersCreated} new reminder(s), ${summary.overdueUpdated} loan(s) marked overdue.`,
        tone: 'success',
      })
    } catch (err) {
      pushToast({
        title: 'Reminder run failed',
        description: err instanceof Error ? err.message : 'Unable to execute reminder job.',
        tone: 'error',
      })
    } finally {
      setRunningReminders(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Badge variant={isLibrarian ? 'teal' : 'blue'}>
            {isLibrarian ? 'Librarian Alert Center' : 'Student Notification Center'}
          </Badge>
          <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
            Notifications ({unreadCount} unread)
          </h1>
          <p className="text-sm text-[var(--is-text-muted)]">
            {isLibrarian
              ? 'Manage renewal alerts, overdue escalations, automated 5d/1d/due-date reminders, and student announcements.'
              : 'Live alerts for due dates (5-day, 1-day, due-date), renewal approvals, reservations, and library notices.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Filter notifications by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | NotificationCategory)}
            className="w-44"
          >
            <option value="all">All Categories</option>
            <option value="due-date">Due-Date Reminders</option>
            <option value="overdue">Overdue Notices</option>
            <option value="renewal">Renewal Updates</option>
            <option value="reservation">Reservations</option>
            <option value="announcement">Announcements</option>
          </Select>
          <Button
            variant="outline"
            size="sm"
            disabled={unreadCount === 0}
            onClick={markAllNotificationsRead}
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            <span>Mark All as Read</span>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          {filteredNotifications.length === 0 ? (
            <EmptyState
              title="All caught up"
              description="No notifications match the selected category right now."
            />
          ) : (
            filteredNotifications.map((item) => (
              <Card
                key={item.id}
                className={`flex flex-wrap items-start justify-between gap-3 p-4 ${
                  !item.read ? 'border-brand-blue/40 bg-brand-blue/5' : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--is-surface-muted)] text-brand-blue dark:text-[#E1B86A]">
                    <Bell className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-sm font-bold text-[var(--is-text)]">
                        {item.title}
                      </h2>
                      <Badge
                        variant={
                          item.category === 'overdue'
                            ? 'error'
                            : item.category === 'renewal'
                              ? 'teal'
                              : 'neutral'
                        }
                      >
                        {item.category}
                      </Badge>
                      {!item.read ? <Badge variant="blue">New</Badge> : null}
                    </div>
                    <p className="text-xs text-[var(--is-text-secondary)]">{item.message}</p>
                    <p className="text-[11px] text-[var(--is-text-muted)]">{item.createdAt}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {item.actionTo ? (
                    <Link to={item.actionTo}>
                      <Button size="sm" variant="outline">
                        Open
                      </Button>
                    </Link>
                  ) : null}
                  {!item.read ? (
                    <Button size="sm" variant="ghost" onClick={() => markNotificationRead(item.id)}>
                      Mark read
                    </Button>
                  ) : null}
                </div>
              </Card>
            ))
          )}
        </div>

        <div className="space-y-4 lg:col-span-5">
          {isLibrarian ? (
            <>
              <Card className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CalendarClock className="h-4 w-4 text-brand-teal" aria-hidden="true" />
                    <h2 className="font-display text-base font-bold text-[var(--is-text)]">
                      Automated Reminder Scheduler
                    </h2>
                  </div>
                  <Badge variant="teal">5d · 1d · Due · Overdue</Badge>
                </div>
                <p className="text-xs text-[var(--is-text-muted)]">
                  Duplicate-proof PostgreSQL scheduler updates overdue loan statuses and dispatches
                  in-app alerts at 5 days, 1 day, due date, and overdue transitions.
                </p>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={runningReminders}
                  onClick={() => void handleRunReminders()}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{runningReminders ? 'Running Check...' : 'Run Reminder Check Now'}</span>
                </Button>
                {lastReminderRun ? (
                  <div className="rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] p-3 text-xs">
                    <p className="font-semibold text-[var(--is-text)]">
                      Processed: {lastReminderRun.remindersCreated} reminder(s) ·{' '}
                      {lastReminderRun.overdueUpdated} overdue update(s)
                    </p>
                    <p className="mt-1 text-[var(--is-text-muted)]">
                      Email channel:{' '}
                      {lastReminderRun.emailStatus === 'active'
                        ? 'Resend active'
                        : 'In-app active (set RESEND_API_KEY + REMINDER_FROM_EMAIL to enable SMTP/email)'}
                    </p>
                  </div>
                ) : null}
                {loanReminders.length > 0 ? (
                  <div className="space-y-1.5 border-t border-[var(--is-border)] pt-2">
                    <p className="text-[11px] font-semibold text-[var(--is-text-muted)] uppercase">
                      Recent Reminder Log ({loanReminders.length})
                    </p>
                    {loanReminders.slice(0, 4).map((rem) => (
                      <div
                        key={rem.id}
                        className="flex items-center justify-between text-[11px] text-[var(--is-text-secondary)]"
                      >
                        <span className="font-mono">{rem.reminderType}</span>
                        <span>{rem.sentAt}</span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </Card>

              <Card className="space-y-3">
                <div className="flex items-center gap-2">
                  <Megaphone
                    className="h-4 w-4 text-brand-blue dark:text-[#E1B86A]"
                    aria-hidden="true"
                  />
                  <h2 className="font-display text-base font-bold text-[var(--is-text)]">
                    Send Library Announcement
                  </h2>
                </div>
                <form onSubmit={handleBroadcast} className="space-y-3">
                  <Select
                    label="Recipient"
                    value={announceTarget}
                    onChange={(e) => setAnnounceTarget(e.target.value)}
                  >
                    <option value="all">
                      All Active Students ({students.filter((s) => s.status === 'active').length})
                    </option>
                    {students.map((stu) => (
                      <option key={stu.id} value={stu.id}>
                        {stu.studentCode} — {stu.name}
                      </option>
                    ))}
                  </Select>
                  <Input
                    label="Title"
                    placeholder="Extended exam reading hours"
                    value={announceTitle}
                    onChange={(e) => setAnnounceTitle(e.target.value)}
                    required
                  />
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-[var(--is-text)]">Message</label>
                    <textarea
                      rows={3}
                      value={announceBody}
                      onChange={(e) => setAnnounceBody(e.target.value)}
                      placeholder="Write a concise library announcement..."
                      required
                      className="w-full rounded-xl border border-[var(--is-border)] bg-[var(--is-surface)] p-3 text-xs text-[var(--is-text)] focus:border-brand-blue focus:outline-none"
                    />
                  </div>
                  <Button type="submit" variant="primary" size="sm" disabled={sendingAnnounce}>
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{sendingAnnounce ? 'Sending...' : 'Send Notification'}</span>
                  </Button>
                </form>
              </Card>
            </>
          ) : (
            <Card className="h-fit space-y-3">
              <h2 className="font-display text-base font-bold text-[var(--is-text)]">
                Notification Preferences
              </h2>
              {(
                [
                  ['reservations', 'Reservation pickup updates'],
                  ['dueDates', '5-day, 1-day & due-date reminders'],
                  ['availability', 'Shelf availability alerts'],
                  ['announcements', 'Library announcements'],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--is-border)] px-3 py-2.5 text-xs font-medium text-[var(--is-text)]"
                >
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={prefs[key]}
                    onChange={(e) => setPrefs((p) => ({ ...p, [key]: e.target.checked }))}
                  />
                </label>
              ))}
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
