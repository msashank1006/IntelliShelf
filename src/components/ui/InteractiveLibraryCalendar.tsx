import { useMemo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { computeLoanMetrics } from '@/features/books/circulationUtils'
import type { Book, BorrowingTransaction, Student } from '@/types/library'
import { cn } from '@/utils/cn'

export interface InteractiveLibraryCalendarProps {
  title?: string
  transactions: BorrowingTransaction[]
  books: Book[]
  students?: Student[]
  dailyFineInr?: number
  showBorrower?: boolean
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function toYmd(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/**
 * Interactive return & reminder calendar highlighting due dates, 5-day / 1-day alerts,
 * and overdue books across both Student and Library Staff dashboards.
 */
export function InteractiveLibraryCalendar({
  title = 'Return & Reminder Calendar',
  transactions,
  books,
  students = [],
  dailyFineInr = 0,
  showBorrower = false,
}: InteractiveLibraryCalendarProps) {
  const todayStr = new Date().toISOString().slice(0, 10)
  const initialDate = useMemo(() => {
    const firstActive = transactions.find((t) => t.status !== 'returned')
    if (firstActive?.dueAt) {
      const [y, m] = firstActive.dueAt.split('-').map(Number)
      if (y && m) return new Date(Date.UTC(y, m - 1, 1))
    }
    const now = new Date()
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
  }, [transactions])

  const [monthCursor, setMonthCursor] = useState<Date>(initialDate)
  const [selectedDate, setSelectedDate] = useState<string>(todayStr)

  const year = monthCursor.getUTCFullYear()
  const monthIndex = monthCursor.getUTCMonth()
  const monthLabel = monthCursor.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })

  const firstWeekday = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay()
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate()

  const activeLoans = useMemo(
    () => transactions.filter((t) => t.status !== 'returned'),
    [transactions],
  )

  const eventsByDate = useMemo(() => {
    const map = new Map<string, BorrowingTransaction[]>()
    for (const loan of activeLoans) {
      const dateKey = loan.dueAt.slice(0, 10)
      const list = map.get(dateKey) ?? []
      list.push(loan)
      map.set(dateKey, list)
    }
    return map
  }, [activeLoans])

  const selectedLoans = useMemo(
    () => eventsByDate.get(selectedDate) ?? [],
    [eventsByDate, selectedDate],
  )

  const cells: Array<{ day: number | null; ymd: string | null }> = []
  for (let i = 0; i < firstWeekday; i++) {
    cells.push({ day: null, ymd: null })
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, ymd: toYmd(year, monthIndex, d) })
  }

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-[#D4A64F]" aria-hidden="true" />
          <h2 className="font-display text-base font-bold text-[var(--is-text)]">{title}</h2>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => setMonthCursor(new Date(Date.UTC(year, monthIndex - 1, 1)))}
            className="cursor-pointer rounded-lg border border-[var(--is-border)] p-1 text-[var(--is-text-muted)] hover:bg-[var(--is-surface-muted)] hover:text-[var(--is-text)]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="min-w-28 text-center text-xs font-semibold text-[var(--is-text)]">
            {monthLabel}
          </span>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => setMonthCursor(new Date(Date.UTC(year, monthIndex + 1, 1)))}
            className="cursor-pointer rounded-lg border border-[var(--is-border)] p-1 text-[var(--is-text-muted)] hover:bg-[var(--is-surface-muted)] hover:text-[var(--is-text)]"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-[var(--is-text-muted)] uppercase">
        {WEEKDAYS.map((day) => (
          <div key={day} className="py-1">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell, idx) => {
          if (!cell.day || !cell.ymd) {
            return <div key={`empty-${idx}`} className="h-9" />
          }
          const dueItems = eventsByDate.get(cell.ymd) ?? []
          const hasOverdue = dueItems.some(
            (l) => computeLoanMetrics(l, dailyFineInr).effectiveStatus === 'overdue',
          )
          const isSelected = selectedDate === cell.ymd
          const isToday = todayStr === cell.ymd

          return (
            <button
              key={cell.ymd}
              type="button"
              onClick={() => setSelectedDate(cell.ymd!)}
              aria-label={`${cell.ymd}: ${dueItems.length} due item(s)`}
              className={cn(
                'relative flex h-9 cursor-pointer flex-col items-center justify-center rounded-xl border text-xs font-medium transition-colors',
                isSelected
                  ? 'border-[#D4A64F] bg-[#0B3528] text-[#F5EDDF]'
                  : isToday
                    ? 'border-brand-teal/60 bg-brand-teal/10 text-[var(--is-text)]'
                    : 'border-transparent text-[var(--is-text-secondary)] hover:border-[var(--is-border)] hover:bg-[var(--is-surface-muted)]',
              )}
            >
              <span>{cell.day}</span>
              {dueItems.length > 0 ? (
                <span
                  className={cn(
                    'mt-0.5 h-1.5 w-1.5 rounded-full',
                    hasOverdue ? 'bg-brand-error' : 'bg-[#D4A64F]',
                  )}
                />
              ) : null}
            </button>
          )
        })}
      </div>

      <div className="space-y-2 border-t border-[var(--is-border)] pt-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[var(--is-text)]">Due on {selectedDate}</span>
          <span className="text-[var(--is-text-muted)]">
            {selectedLoans.length} book{selectedLoans.length === 1 ? '' : 's'}
          </span>
        </div>
        {selectedLoans.length === 0 ? (
          <p className="text-xs text-[var(--is-text-muted)]">
            No scheduled returns on this date. Gold dots mark upcoming due dates; red dots mark
            overdue items.
          </p>
        ) : (
          <div className="space-y-1.5">
            {selectedLoans.slice(0, 4).map((loan) => {
              const bk = books.find((b) => b.id === loan.bookId)
              const stu = showBorrower ? students.find((s) => s.id === loan.studentId) : null
              const computed = computeLoanMetrics(loan, dailyFineInr)
              return (
                <div
                  key={loan.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--is-border)] bg-[var(--is-surface-muted)] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[var(--is-text)]">
                      {bk?.title ?? loan.bookId}
                    </p>
                    {stu ? (
                      <p className="truncate text-[11px] text-[var(--is-text-muted)]">
                        {stu.name} ({stu.studentCode})
                      </p>
                    ) : null}
                  </div>
                  <Badge variant={computed.effectiveStatus === 'overdue' ? 'error' : 'teal'}>
                    {computed.effectiveStatus === 'overdue'
                      ? `${computed.overdueDays}d overdue`
                      : computed.daysRemaining === 0
                        ? 'Due today'
                        : `${computed.daysRemaining}d left`}
                  </Badge>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </Card>
  )
}
