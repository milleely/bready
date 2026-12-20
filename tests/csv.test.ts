import { describe, expect, it } from 'vitest'
import { parseStatementCsv } from '@/lib/import/csv'

describe('parseStatementCsv', () => {
  it('parses a signed amount column and skips card payments', () => {
    const csv = `Date,Description,Amount
2026-11-02,TRADER JOE'S,54.21
2026-11-03,PAYMENT THANK YOU,-200.00
2026-11-04,UBER TRIP,18.40`

    const result = parseStatementCsv(csv)
    expect(result.detectedColumns?.date).toBe('Date')
    expect(result.transactions).toHaveLength(3)
    expect(result.transactions[0]).toMatchObject({
      date: '2026-11-02',
      amount: 54.21,
      description: "TRADER JOE'S",
    })
    expect(result.transactions[1].skipByDefault).toBe(true)
    expect(result.transactions[2].skipByDefault).toBe(false)
  })

  it('supports debit/credit split columns and US dates', () => {
    const csv = `Transaction Date,Payee,Debit,Credit
11/05/2026,SHELL OIL,42.10,
11/06/2026,AUTOPAY,,42.10`

    const result = parseStatementCsv(csv)
    expect(result.transactions).toHaveLength(2)
    expect(result.transactions[0]).toMatchObject({
      date: '2026-11-05',
      amount: 42.10,
      description: 'SHELL OIL',
    })
    expect(result.transactions[1].skipByDefault).toBe(true)
  })
})
