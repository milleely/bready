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
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    }
  }

  const parsed = new Date(trimmed)
  if (!Number.isNaN(parsed.getTime())) {
    return toCalendarDateString(parsed)
  }
  return null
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

  const warnings: string[] = []
  if (!dateHeader) warnings.push('Could not detect a date column')
  if (!descriptionHeader) warnings.push('Could not detect a description column')
  if (!amountHeader && !debitHeader && !creditHeader) {
    warnings.push('Could not detect amount or debit/credit columns')
  }

  const transactions: ParsedTransaction[] = []

  for (const row of parsed.data) {
    if (!dateHeader || !descriptionHeader) break

    const date = parseCsvDate(row[dateHeader])
    const description = String(row[descriptionHeader] ?? '').trim()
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

    const typeValue = typeHeader ? String(row[typeHeader] ?? '') : ''
    if (/\bcredit\b/i.test(typeValue) && !/\bdebit\b/i.test(typeValue)) {
      explicitCredit = true
    }

    const skip = classifySkip(description, amount, explicitCredit)
    const absoluteAmount = Math.abs(amount)

    try {
      parseCalendarDate(date)
    } catch {
      continue
    }

    transactions.push({
      date,
      amount: absoluteAmount,
      description,
      merchant: merchantFromDescription(description),
      accountLast4: extractAccountLast4(`${description} ${Object.values(row).join(' ')}`),
      source: 'csv',
      raw: row,
      skipByDefault: skip.skipByDefault,
      skipReason: skip.skipReason,
    })
  }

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
    },
  }
}
