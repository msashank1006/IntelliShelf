import type { BorrowingTransaction } from '@/types/library'

export interface LoanComputedStatus {
  effectiveStatus: 'borrowed' | 'returned' | 'overdue'
  overdueDays: number
  fineInr: number
  daysRemaining: number
}

/**
 * Computes deterministic loan status, overdue days, and fine amount (₹0/day default policy).
 */
export function computeLoanMetrics(
  txn: Pick<BorrowingTransaction, 'status' | 'dueAt' | 'returnedAt'>,
  dailyFineInr = 0,
  nowDate = new Date(),
): LoanComputedStatus {
  if (txn.returnedAt || txn.status === 'returned') {
    return {
      effectiveStatus: 'returned',
      overdueDays: 0,
      fineInr: 0,
      daysRemaining: 0,
    }
  }

  const todayUtc = Date.UTC(nowDate.getUTCFullYear(), nowDate.getUTCMonth(), nowDate.getUTCDate())
  const [y, m, d] = txn.dueAt.slice(0, 10).split('-').map(Number)
  const dueUtc = y && m && d ? Date.UTC(y, m - 1, d) : todayUtc
  const diffDays = Math.round((dueUtc - todayUtc) / (24 * 60 * 60 * 1000))

  if (diffDays < 0 || txn.status === 'overdue') {
    const overdueDays = Math.max(1, Math.abs(diffDays))
    return {
      effectiveStatus: 'overdue',
      overdueDays,
      fineInr: Number((overdueDays * Math.max(0, dailyFineInr)).toFixed(2)),
      daysRemaining: diffDays,
    }
  }

  return {
    effectiveStatus: 'borrowed',
    overdueDays: 0,
    fineInr: 0,
    daysRemaining: diffDays,
  }
}
