import { z } from 'zod'
import { getOpenAIClient } from '@/lib/openai'
import { parseCalendarDate, toCalendarDateString } from '@/lib/dates'
import type { ImportSource, NormalizedParseResult, ParsedTransaction } from './types'
import { classifySkip, extractAccountLast4, merchantFromDescription } from './skip-rules'

const extractedTransactionSchema = z.object({
  date: z.string(),
  amount: z.coerce.number(),
  description: z.string(),
  merchant: z.string().optional(),
  accountLast4: z.string().optional(),
  isCredit: z.boolean().optional(),
})

const extractionSchema = z.object({
  transactions: z.array(extractedTransactionSchema),
})

const EXTRACTION_PROMPT = `Extract every posted transaction from this bank or credit card statement.
Return JSON only with this shape:
{"transactions":[{"date":"YYYY-MM-DD","amount":12.34,"description":"...","merchant":"...","accountLast4":"1234","isCredit":false}]}
Rules:
- amount is a positive number in dollars
- isCredit is true for payments, refunds, and credits
- accountLast4 must be only the last 4 digits if present; never include a full account number
- skip balances, interest summaries, and running totals
- use the posted or transaction date`

function coerceExtractedDate(value: string): string | null {
  try {
    return toCalendarDateString(parseCalendarDate(value))
  } catch {
    const parsed = new Date(value)
    if (Number.isNaN(parsed.getTime())) return null
    return toCalendarDateString(parsed)
  }
}

function toParsedTransactions(
  payload: z.infer<typeof extractionSchema>,
  source: ImportSource
): ParsedTransaction[] {
  const transactions: ParsedTransaction[] = []
  for (const row of payload.transactions) {
    const date = coerceExtractedDate(row.date)
    const description = row.description.trim()
    if (!date || !description || !Number.isFinite(row.amount) || row.amount === 0) continue

    const skip = classifySkip(description, row.isCredit ? -Math.abs(row.amount) : row.amount, !!row.isCredit)
    const last4 = row.accountLast4?.replace(/\D/g, '').slice(-4)

    transactions.push({
      date,
      amount: Math.abs(row.amount),
      description,
      merchant: row.merchant?.trim() || merchantFromDescription(description),
      accountLast4: last4 && last4.length === 4 ? last4 : extractAccountLast4(description),
      source,
      raw: { ...row, accountLast4: last4 },
      skipByDefault: skip.skipByDefault,
      skipReason: skip.skipReason,
    })
  }
  return transactions
}

async function extractWithOpenAI(options: {
  source: ImportSource
  text?: string
  imageDataUrl?: string
  pdfBase64?: string
  filename?: string
}): Promise<NormalizedParseResult> {
  const client = getOpenAIClient()
  if (!client) {
    return {
      transactions: [],
      warnings: ['OPENAI_API_KEY is not configured, so PDF/image extraction is unavailable'],
    }
  }

  const content: Array<Record<string, unknown>> = [{ type: 'text', text: EXTRACTION_PROMPT }]
  if (options.text) {
    content.push({ type: 'text', text: options.text.slice(0, 20000) })
  }
  if (options.imageDataUrl) {
    content.push({ type: 'image_url', image_url: { url: options.imageDataUrl } })
  }
  if (options.pdfBase64) {
    content.push({
      type: 'file',
      file: {
        filename: options.filename || 'statement.pdf',
        file_data: `data:application/pdf;base64,${options.pdfBase64}`,
      },
    })
  }

  const response = await client.chat.completions.create({
    model: 'gpt-4o',
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'user',
        content: content as never,
      },
    ],
  })

  const raw = response.choices[0]?.message?.content
  if (!raw) {
    return { transactions: [], warnings: ['The extraction model returned an empty response'] }
  }

  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch {
    return { transactions: [], warnings: ['The extraction model returned invalid JSON'] }
  }

  const parsed = extractionSchema.safeParse(json)
  if (!parsed.success) {
    return { transactions: [], warnings: ['The extraction model returned unexpected JSON'] }
  }

  return {
    transactions: toParsedTransactions(parsed.data, options.source),
    warnings: [],
  }
}

export async function extractTransactionsFromText(text: string, source: ImportSource): Promise<NormalizedParseResult> {
  return extractWithOpenAI({ source, text })
}

export async function extractTransactionsFromImage(buffer: Buffer, mimeType: string): Promise<NormalizedParseResult> {
  const imageDataUrl = `data:${mimeType};base64,${buffer.toString('base64')}`
  return extractWithOpenAI({ source: 'image', imageDataUrl })
}

export async function extractTransactionsFromPdfVision(buffer: Buffer, filename: string): Promise<NormalizedParseResult> {
  return extractWithOpenAI({
    source: 'pdf',
    pdfBase64: buffer.toString('base64'),
    filename,
  })
}
