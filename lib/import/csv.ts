import { parse } from 'papaparse'
import { parseCalendarDate, toCalendarDateString } from '@/lib/dates'
import type { NormalizedParseResult, ParsedTransaction } from './types'
import { classifySkip, extractAccountLast4, merchantFromDescription } from './skip-rules'

const DATE_HEADERS = ['date', 'transaction date', 'trans date', 'posted date', 'post date', 'posting date', 'transaction dt']
const DESCRIPTION_HEADERS = ['description', 'memo', 'payee', 'name', 'transaction', 'details', 'merchant']
const AMOUNT_HEADERS = ['amount', 'transaction amount', 'amt']
const DEBIT_HEADERS = ['debit', 'withdrawal', 'withdrawals', 'charge', 'charges']
const CREDIT_HEADERS = ['credit', 'deposit', 'deposits', 'payment']
const TYPE_HEADERS = ['type', 'transaction type', 'debit/credit']
const CATEGORY_HEADERS = ['category', 'merchant category', 'spending category']

const MONTH_INDEX: Record<string, number> = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
}

type TransactionKind = 'spend' | 'payment' | 'refund' | 'transfer'

interface PendingCsvRow {
  date: string
  description: string
  amount: number
  explicitCredit: boolean
  typeValue: string
  sourceCategory?: string
  row: Record<string, string>
}

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ')
}

function findHeader(headers: string[], aliases: string[]): string | null {
  const normalized = headers.map((header) => ({ raw: header, key: normalizeHeader(header) }))
  for (const alias of aliases) {
    const exact = normalized.find((header) => header.key === alias)
    if (exact) return exact.raw
  }
  for (const alias of aliases) {
    const partial = normalized.find((header) => header.key.includes(alias))
    if (partial) return partial.raw
  }
  return null
}

function parseAmount(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed) return null
  const negative = /^\(.*\)$/.test(trimmed) || trimmed.startsWith('-')
  const numeric = Number(trimmed.replace(/[$,()\s]/g, '').replace(/^-/, ''))
  if (!Number.isFinite(numeric)) return null
  return negative ? -Math.abs(numeric) : numeric
}

function formatDateParts(year: number, month: number, day: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function parseCsvDate(value: unknown): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return toCalendarDateString(value)
  }
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed) return null

  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return trimmed.slice(0, 10)
  }

  const mdy = trimmed.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/)
  if (mdy) {
    const month = Number(mdy[1])
    const day = Number(mdy[2])
    let year = Number(mdy[3])
    if (year < 100) year += 2000
    return formatDateParts(year, month, day)
  }

  const dayMonthYear = trimmed.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/)
  if (dayMonthYear) {
    const month = MONTH_INDEX[dayMonthYear[2].toLowerCase()]
    if (month) return formatDateParts(Number(dayMonthYear[3]), month, Number(dayMonthYear[1]))
  }

  const monthDayYear = trimmed.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/)
  if (monthDayYear) {
    const month = MONTH_INDEX[monthDayYear[1].toLowerCase()]
    if (month) return formatDateParts(Number(monthDayYear[3]), month, Number(monthDayYear[2]))
  }

  const parsed = new Date(trimmed)
  if (!Number.isNaN(parsed.getTime())) {
    return toCalendarDateString(parsed)
  }
  return null
}

function recognizedType(typeValue: string): TransactionKind | null {
  const value = typeValue.trim().toLowerCase()
  if (!value) return null
  if (/^(purchase|purchases|sale|sales|debit|charge|withdrawal|pos)$/.test(value)) return 'spend'
  if (/^(payment|payments|card payment|autopay|bill payment)$/.test(value)) return 'payment'
  if (/^(refund|refunds|credit|return|reversal|chargeback|credit adjustment)$/.test(value)) return 'refund'
  if (/^(transfer|transfers)$/.test(value)) return 'transfer'
  if (/\bpurchase\b/.test(value) && !/\brefund\b/.test(value)) return 'spend'
  if (/\b(payment|autopay)\b/.test(value)) return 'payment'
  if (/\b(refund|return|reversal|chargeback)\b/.test(value)) return 'refund'
  if (/\bcredit\b/.test(value) && !/\bdebit\b/.test(value)) return 'refund'
  if (/\btransfer\b/.test(value)) return 'transfer'
  return null
}

function detectSpendingIsNegative(rows: PendingCsvRow[]): boolean {
  const typedSpend = rows.filter((row) => recognizedType(row.typeValue) === 'spend')
  const sample = typedSpend.length > 0 ? typedSpend : rows.filter((row) => !row.explicitCredit)
  const negative = sample.filter((row) => row.amount < 0).length
  const positive = sample.filter((row) => row.amount > 0).length
  return negative > positive
}

function classifyPendingRow(
  pending: PendingCsvRow,
  spendingIsNegative: boolean
): { skipByDefault: boolean; skipReason?: string } {
  const kind = recognizedType(pending.typeValue)

  if (kind === 'payment') {
    return { skipByDefault: true, skipReason: 'card payment' }
  }
  if (kind === 'transfer') {
    return { skipByDefault: true, skipReason: 'transfer' }
  }
  if (kind === 'refund') {
    return { skipByDefault: true, skipReason: 'credit or refund' }
  }

  let isCredit = pending.explicitCredit
  if (kind !== 'spend' && !pending.explicitCredit) {
    isCredit = spendingIsNegative ? pending.amount > 0 : pending.amount < 0
  }

  const signedAmount = isCredit ? -Math.abs(pending.amount) : Math.abs(pending.amount)
  return classifySkip(pending.description, signedAmount, isCredit)
}

export function parseStatementCsv(csvText: string): NormalizedParseResult {
  const parsed = parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header) => header.trim(),
  })

  const headers = parsed.meta.fields?.filter(Boolean) ?? []
  const dateHeader = findHeader(headers, DATE_HEADERS)
  const descriptionHeader = findHeader(headers, DESCRIPTION_HEADERS)
  const amountHeader = findHeader(headers, AMOUNT_HEADERS)
  const debitHeader = findHeader(headers, DEBIT_HEADERS)
  const creditHeader = findHeader(headers, CREDIT_HEADERS)
  const typeHeader = findHeader(headers, TYPE_HEADERS)
  const categoryHeader = findHeader(headers, CATEGORY_HEADERS)

  const warnings: string[] = []
  if (!dateHeader) warnings.push('Could not detect a date column')
  if (!descriptionHeader) warnings.push('Could not detect a description column')
  if (!amountHeader && !debitHeader && !creditHeader) {
    warnings.push('Could not detect amount or debit/credit columns')
  }

  const pendingRows: PendingCsvRow[] = []

  for (const row of parsed.data) {
    if (!dateHeader || !descriptionHeader) break

    const date = parseCsvDate(row[dateHeader])
    const typeValue = typeHeader ? String(row[typeHeader] ?? '').trim() : ''
    const description = String(row[descriptionHeader] ?? '').trim() || typeValue
    if (!date || !description) continue

    let amount: number | null = null
    let explicitCredit = false

    if (debitHeader || creditHeader) {
      const debit = debitHeader ? parseAmount(row[debitHeader]) : null
      const credit = creditHeader ? parseAmount(row[creditHeader]) : null
      if (debit && debit !== 0) {
        amount = Math.abs(debit)
      } else if (credit && credit !== 0) {
        amount = Math.abs(credit)
        explicitCredit = true
      }
    }

    if (amount === null && amountHeader) {
      amount = parseAmount(row[amountHeader])
    }

    if (amount === null || amount === 0) continue

    if (/\bcredit\b/i.test(typeValue) && !/\bdebit\b/i.test(typeValue)) {
      explicitCredit = true
    }

    try {
      parseCalendarDate(date)
    } catch {
      continue
    }

    const sourceCategory = categoryHeader ? String(row[categoryHeader] ?? '').trim() : ''

    pendingRows.push({
      date,
      description,
      amount,
      explicitCredit,
      typeValue,
      sourceCategory: sourceCategory || undefined,
      row,
    })
  }

  const usesSplitColumns = Boolean(debitHeader || creditHeader)
  const spendingIsNegative = usesSplitColumns ? false : detectSpendingIsNegative(pendingRows)

  const transactions: ParsedTransaction[] = pendingRows.map((pending) => {
    const skip = classifyPendingRow(pending, spendingIsNegative)
    return {
      date: pending.date,
      amount: Math.abs(pending.amount),
      description: pending.description,
      merchant: merchantFromDescription(pending.description),
      accountLast4: extractAccountLast4(`${pending.description} ${Object.values(pending.row).join(' ')}`),
      source: 'csv',
      raw: pending.row,
      sourceCategory: pending.sourceCategory,
      skipByDefault: skip.skipByDefault,
      skipReason: skip.skipReason,
    }
  })

  if (parsed.errors.length > 0) {
    warnings.push(`CSV parser reported ${parsed.errors.length} row issue(s)`)
  }

  return {
    transactions,
    warnings,
    detectedColumns: {
      date: dateHeader,
      description: descriptionHeader,
      amount: amountHeader,
      debit: debitHeader,
      credit: creditHeader,
      type: typeHeader,
      category: categoryHeader,
    },
  }
}
