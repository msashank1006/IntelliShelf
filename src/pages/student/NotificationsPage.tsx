import { useState } from 'react'
import { Bell, CheckCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, Button, Card, EmptyState } from '@/components/ui'
import { useLibraryStore } from '@/stores/useLibraryStore'

/**
 * Page 20 — Student notifications center with read/unread state and local alert preferences.
 */
export function NotificationsPage() {
  const notifications = useLibraryStore((state) => state.notifications)
  const activeStudentId = useLibraryStore((state) => state.activeStudentId)
  const markNotificationRead = useLibraryStore((state) => state.markNotificationRead)
  const markAllNotificationsRead = useLibraryStore((state) => state.markAllNotificationsRead)

  const [prefs, setPrefs] = useState({
    reservations: true,
    dueDates: true,
    availability: true,
    announcements: false,
  })

  const myNotifications = notifications.filter((n) => n.studentId === activeStudentId)
  const unreadCount = myNotifications.filter((n) => !n.read).length

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Badge variant="blue">Demonstration Alerts</Badge>
          <h1 className="mt-2 font-display text-2xl font-bold text-[var(--is-text)] sm:text-3xl">
            Notifications ({unreadCount} unread)
          </h1>
        </div>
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

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-8">
          {myNotifications.length === 0 ? (
            <EmptyState
              title="All caught up"
              description="No demonstration notifications right now."
            />
          ) : (
            myNotifications.map((item) => (
              <Card
                key={item.id}
                className={`flex flex-wrap items-start justify-between gap-3 p-4 ${
                  !item.read ? 'border-brand-blue/40 bg-brand-blue/5' : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--is-surface-muted)] text-brand-blue">
                    <Bell className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-sm font-bold text-[var(--is-text)]">
                        {item.title}
                      </h2>
                      <Badge variant="neutral">{item.category}</Badge>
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

        <Card className="h-fit space-y-3 lg:col-span-4">
          <h2 className="font-display text-base font-bold text-[var(--is-text)]">
            Notification Preferences
          </h2>
          {(
            [
              ['reservations', 'Reservation pickup updates'],
              ['dueDates', 'Due-date reminders'],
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
      </div>
    </div>
  )
}
