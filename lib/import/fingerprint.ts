import { createHash } from 'crypto'
import { toCalendarDateString } from '@/lib/dates'

export function normalizeDescription(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\b(pos|debit|credit|purchase|visa|mc|card|xxxx+\d*)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function amountToCents(amount: number): number {
  return Math.round(amount * 100)
}

export function buildImportFingerprint(input: {
  householdId: string
  date: Date | string
  amount: number
  description: string
}): string {
  const payload = [
    input.householdId,
    toCalendarDateString(input.date),
    String(amountToCents(input.amount)),
    normalizeDescription(input.description),
  ].join('|')

  return createHash('sha256').update(payload).digest('hex')
}

function tokenSet(value: string): Set<string> {
  return new Set(normalizeDescription(value).split(' ').filter(Boolean))
}

export function descriptionSimilarity(a: string, b: string): number {
  const left = tokenSet(a)
  const right = tokenSet(b)
  if (left.size === 0 && right.size === 0) return 1
  if (left.size === 0 || right.size === 0) return 0

  let intersection = 0
  for (const token of left) {
    if (right.has(token)) intersection += 1
  }
  return intersection / Math.max(left.size, right.size)
}

export function daysBetween(a: Date | string, b: Date | string): number {
  const left = new Date(`${toCalendarDateString(a)}T12:00:00.000Z`).getTime()
  const right = new Date(`${toCalendarDateString(b)}T12:00:00.000Z`).getTime()
  return Math.abs(left - right) / (24 * 60 * 60 * 1000)
}

export interface ExistingExpenseMatch {
  id: string
  date: Date | string
  amount: number
  description: string
  importFingerprint?: string | null
}

export type DuplicateKind = 'none' | 'exact' | 'fuzzy'

export interface DuplicateMatch {
  kind: DuplicateKind
  expenseId?: string
}

export function matchDuplicate(
  candidate: { date: Date | string; amount: number; description: string; fingerprint: string },
  existing: ExistingExpenseMatch[]
): DuplicateMatch {
  const exact = existing.find((expense) => {
    if (expense.importFingerprint && expense.importFingerprint === candidate.fingerprint) {
      return true
    }
    return (
      toCalendarDateString(expense.date) === toCalendarDateString(candidate.date) &&
      amountToCents(expense.amount) === amountToCents(candidate.amount) &&
      normalizeDescription(expense.description) === normalizeDescription(candidate.description)
    )
  })

  if (exact) {
    return { kind: 'exact', expenseId: exact.id }
  }

  const fuzzy = existing.find((expense) => {
    return (
      amountToCents(expense.amount) === amountToCents(candidate.amount) &&
      daysBetween(expense.date, candidate.date) <= 2 &&
      descriptionSimilarity(expense.description, candidate.description) >= 0.5
    )
  })

  if (fuzzy) {
    return { kind: 'fuzzy', expenseId: fuzzy.id }
  }

  return { kind: 'none' }
}
