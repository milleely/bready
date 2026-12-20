const SKIP_PATTERNS: Array<{ reason: string; pattern: RegExp }> = [
  { reason: 'card payment', pattern: /\b(payment thank you|thank you[- ]payment|autopay|automatic payment|online payment|card payment|payment received)\b/i },
  { reason: 'transfer', pattern: /\b(transfer|xfer|zelle|venmo cashout|ach transfer|wire transfer)\b/i },
  { reason: 'credit or refund', pattern: /\b(refund|credit adjustment|statement credit|cashback|cash back)\b/i },
]

export function classifySkip(description: string, amount: number, explicitCredit = false): {
  skipByDefault: boolean
  skipReason?: string
} {
  if (explicitCredit || amount < 0) {
    return { skipByDefault: true, skipReason: 'credit or refund' }
  }

  for (const rule of SKIP_PATTERNS) {
    if (rule.pattern.test(description)) {
      return { skipByDefault: true, skipReason: rule.reason }
    }
  }

  return { skipByDefault: false }
}

export function merchantFromDescription(description: string): string {
  return description
    .replace(/\s+/g, ' ')
    .replace(/\b(pos|debit|purchase|visa|checkcard)\b/gi, '')
    .trim()
    .slice(0, 80)
}

export function extractAccountLast4(text: string): string | undefined {
  const match = text.match(/(?:ending in|acct|account|card)\s*[#:*x-]*\s*(\d{4})\b/i)
    || text.match(/\b(?:x{2,}|\*{2,})(\d{4})\b/i)
  return match?.[1]
}
