import type { NormalizedParseResult } from './types'
import { extractTransactionsFromPdfVision, extractTransactionsFromText } from './openai-extract'

async function extractPdfText(buffer: Buffer): Promise<string> {
  try {
    const { extractText } = await import('unpdf')
    const result = await extractText(new Uint8Array(buffer), { mergePages: true })
    return (result.text || '').trim()
  } catch (error) {
    console.error('[import] PDF text extraction failed:', error instanceof Error ? error.message : 'unknown')
    return ''
  }
}

export async function parseStatementPdf(buffer: Buffer, filename: string): Promise<NormalizedParseResult> {
  const text = await extractPdfText(buffer)
  if (text.length >= 80) {
    const fromText = await extractTransactionsFromText(text, 'pdf')
    if (fromText.transactions.length > 0) {
      return fromText
    }
  }

  const fromVision = await extractTransactionsFromPdfVision(buffer, filename)
  if (fromVision.transactions.length === 0 && text.length < 80) {
    fromVision.warnings.push('This PDF looks scanned or image-only, and vision extraction found no transactions')
  }
  return fromVision
}
