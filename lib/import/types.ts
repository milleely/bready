export type ImportSource = 'csv' | 'pdf' | 'image' | 'json'

export interface ParsedTransaction {
  date: string
  amount: number
  description: string
  merchant: string
  accountLast4?: string
  source: ImportSource
  raw: Record<string, unknown>
  sourceCategory?: string
  skipByDefault?: boolean
  skipReason?: string
}

export interface NormalizedParseResult {
  transactions: ParsedTransaction[]
  warnings: string[]
  detectedColumns?: Record<string, string | null>
}

export const IMPORT_FILE_MAX_BYTES = 8 * 1024 * 1024
