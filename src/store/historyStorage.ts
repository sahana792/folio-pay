import type { Transaction, TransactionStatus } from '../types/payment'

const key = 'folio-pay-transactions-v1'
const statuses: TransactionStatus[] = ['processing', 'success', 'failed', 'timeout']

function isTransaction(entry: unknown): entry is Transaction {
  if (typeof entry !== 'object' || entry === null) return false
  const value = entry as Partial<Transaction>
  return typeof value.id === 'string'
    && typeof value.amountMinor === 'number'
    && Number.isSafeInteger(value.amountMinor)
    && value.amountMinor > 0
    && (value.currency === 'INR' || value.currency === 'USD')
    && value.status !== undefined
    && statuses.includes(value.status)
    && typeof value.timestamp === 'string'
    && Number.isFinite(Date.parse(value.timestamp))
    && (value.attempt === 1 || value.attempt === 2 || value.attempt === 3)
    && ['visa', 'mastercard', 'amex', 'unknown'].includes(value.cardType ?? '')
    && typeof value.lastFour === 'string'
    && /^\d{4}$/.test(value.lastFour)
    && (value.reason === undefined || typeof value.reason === 'string')
    && (value.failureKind === undefined || ['gateway', 'network', 'aborted', 'timeout'].includes(value.failureKind))
}

function historyRecord(transaction: Transaction): Transaction {
  const { id, amountMinor, currency, status, timestamp, attempt, cardType, lastFour, failureKind, reason } = transaction
  return { id, amountMinor, currency, status, timestamp, attempt, cardType, lastFour, failureKind, reason }
}

export function readHistory(): Transaction[] {
  try {
    const entries: unknown = JSON.parse(globalThis.localStorage.getItem(key) ?? '[]')
    if (!Array.isArray(entries)) return []
    const history = entries.filter(isTransaction).map(historyRecord)
    if (!history.some((entry) => entry.status === 'processing')) return history

    const recovered = history.map((entry): Transaction => entry.status === 'processing'
      ? { ...entry, status: 'failed', failureKind: 'aborted', reason: 'The payment was interrupted.' }
      : entry)
    saveHistory(recovered)
    return recovered
  } catch {
    return []
  }
}

export function saveHistory(history: Transaction[]): void {
  try {
    globalThis.localStorage.setItem(key, JSON.stringify(history.map(historyRecord)))
  } catch {
    // Keep the session usable when browser storage is unavailable.
  }
}
