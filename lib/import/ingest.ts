import { createHash } from 'crypto'
import { parseStatementCsv } from './csv'
import { parseStatementPdf } from './pdf'
import { extractTransactionsFromImage } from './openai-extract'
import { parseCalendarDate } from '@/lib/dates'
import type { ImportSource, NormalizedParseResult, ParsedTransaction } from './types'
import { classifySkip, merchantFromDescription } from './skip-rules'
import { IMPORT_FILE_MAX_BYTES } from './types'

export function hashBuffer(buffer: Buffer): string {
  return createHash('sha256').update(buffer).digest('hex')
}

export function detectSource(filename: string, mimeType: string): ImportSource | null {
  const lower = filename.toLowerCase()
  if (mimeType.includes('csv') || lower.endsWith('.csv') || mimeType === 'text/plain') return 'csv'
  if (mimeType === 'application/pdf' || lower.endsWith('.pdf')) return 'pdf'
  if (mimeType.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(lower)) return 'image'
  return null
}

export async function ingestFile(input: {
  buffer: Buffer
  filename: string
  mimeType: string
}): Promise<NormalizedParseResult & { source: ImportSource; fileHash: string }> {
  if (input.buffer.byteLength > IMPORT_FILE_MAX_BYTES) {
    throw new Error('File is larger than 8 MB')
  }

  const source = detectSource(input.filename, input.mimeType)
  if (!source) {
    throw new Error('Unsupported file type. Upload a CSV, PDF, or image.')
  }

  const fileHash = hashBuffer(input.buffer)

  if (source === 'csv') {
    return { ...parseStatementCsv(input.buffer.toString('utf8')), source, fileHash }
  }
  if (source === 'pdf') {
    return { ...(await parseStatementPdf(input.buffer, input.filename)), source, fileHash }
  }
  return {
    ...(await extractTransactionsFromImage(input.buffer, input.mimeType || 'image/png')),
    source,
    fileHash,
  }
}

export function normalizeJsonTransactions(rows: unknown): NormalizedParseResult {
  if (!Array.isArray(rows)) {
    throw new Error('transactions must be an array')
  }

  const transactions: ParsedTransaction[] = []
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue
    const item = row as Record<string, unknown>
    const description = String(item.description ?? '').trim()
    const amount = Number(item.amount)
    if (!description || !Number.isFinite(amount) || amount === 0) continue

    let date: string
    try {
      date = parseCalendarDate(String(item.date ?? '')).toISOString().slice(0, 10)
    } catch {
      continue
    }

    const isCredit = Boolean(item.isCredit) || amount < 0
    const skip = classifySkip(description, isCredit ? -Math.abs(amount) : amount, isCredit)
    const last4 = typeof item.accountLast4 === 'string' ? item.accountLast4.replace(/\D/g, '').slice(-4) : undefined

    transactions.push({
      date,
      amount: Math.abs(amount),
      description,
      merchant: typeof item.merchant === 'string' && item.merchant.trim()
        ? item.merchant.trim()
        : merchantFromDescription(description),
      accountLast4: last4 && last4.length === 4 ? last4 : undefined,
      source: 'json',
      raw: item,
      skipByDefault: skip.skipByDefault,
      skipReason: skip.skipReason,
    })
  }

  return { transactions, warnings: [] }
}
