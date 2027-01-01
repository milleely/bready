import { describe, expect, it } from 'vitest'
import { parseStatementCsv } from '@/lib/import/csv'
import { classifySkip } from '@/lib/import/skip-rules'
import { mapSourceCategory } from '@/lib/import/category-rules'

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
    expect(result.transactions[1].skipReason).toBe('card payment')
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

  it('treats negative amounts as purchases when spending is negative', () => {
    const csv = `transaction_date,account_name,transaction_type,status,merchant,amount,currency,notes,category,tags
2026-12-09,Credit card,Purchase,Completed,CITY RIDESHARE,-14.24,CAD,,Taxis and rideshares,
2026-12-10,Credit card,Purchase,Completed,CORNER BISTRO,-49.73,CAD,,Restaurants,
2026-12-11,Credit card,Purchase,Completed,FRESH MARKET,-37.67,CAD,,Groceries,
2026-12-12,Credit card,Payment,Completed,,200.00,CAD,,Uncategorized,
2026-12-13,Credit card,Refund,Completed,CORNER BISTRO,12.00,CAD,,Restaurants,`

    const result = parseStatementCsv(csv)
    expect(result.transactions).toHaveLength(5)

    const rideshare = result.transactions[0]
    expect(rideshare).toMatchObject({
      date: '2026-12-09',
      amount: 14.24,
      description: 'CITY RIDESHARE',
      skipByDefault: false,
      sourceCategory: 'Taxis and rideshares',
    })
    expect(rideshare.skipReason).toBeUndefined()

    expect(result.transactions[1].skipByDefault).toBe(false)
    expect(result.transactions[2].skipByDefault).toBe(false)
    expect(result.transactions[3]).toMatchObject({
      description: 'Payment',
      amount: 200,
      skipByDefault: true,
      skipReason: 'card payment',
    })
    expect(result.transactions[4]).toMatchObject({
      skipByDefault: true,
      skipReason: 'credit or refund',
    })
  })

  it('detects a negative spending convention even without a type column', () => {
    const csv = `Date,Description,Amount
2026-12-09,CITY RIDESHARE,-14.24
2026-12-10,CORNER BISTRO,-49.73
2026-12-11,FRESH MARKET,-37.67
2026-12-12,INCOMING FUNDS,200.00`

    const result = parseStatementCsv(csv)
    expect(result.transactions.filter((row) => !row.skipByDefault)).toHaveLength(3)
    expect(result.transactions[0].skipByDefault).toBe(false)
    expect(result.transactions[3].skipByDefault).toBe(true)
    expect(result.transactions[3].skipReason).toBe('credit or refund')
  })

  it('keeps charges positive and flags payments and refunds on issuer exports', () => {
    const csv = `Date,Date Processed,Description,Amount,Foreign Spend Amount,Commission,Exchange Rate,Additional Information,Merchant,Address,City / Province,Postal Code,Country,Reference
29 Dec 2026,29 Dec 2026,CITY RIDESHARE,14.24,,,,,CITY RIDESHARE,100 QUEEN ST,"TORONTO
ON",M5V 2A5,CANADA,'REF1'
26 Dec 2026,26 Dec 2026,PAYMENT RECEIVED - THANK YOU,-200.00,,,,,,,,,,
26 Dec 2026,26 Dec 2026,APP STORE REFUND,-12.00,,,,,APP STORE,"1 MAIN ST
UNIT 2","TORONTO
ON",M5V 1A1,CANADA,'REF2'
02 Dec 2026,02 Dec 2026,CORNER BISTRO,49.73,,,,,CORNER BISTRO,3 BALDWIN ST,"TORONTO
ON",M5T 1L1,CANADA,'REF3'`

    const result = parseStatementCsv(csv)
    expect(result.transactions).toHaveLength(4)
    expect(result.transactions.map((row) => row.date)).toEqual([
      '2026-12-29',
      '2026-12-26',
      '2026-12-26',
      '2026-12-02',
    ])
    expect(result.transactions[0]).toMatchObject({
      amount: 14.24,
      skipByDefault: false,
    })
    expect(result.transactions[1]).toMatchObject({
      skipByDefault: true,
      skipReason: 'card payment',
    })
    expect(result.transactions[2]).toMatchObject({
      skipByDefault: true,
      skipReason: 'credit or refund',
    })
    expect(result.transactions[3].skipByDefault).toBe(false)
  })
})

describe('classifySkip', () => {
  it('labels payment descriptions before treating a negative amount as a credit', () => {
    expect(classifySkip('PAYMENT RECEIVED - THANK YOU', -200)).toEqual({
      skipByDefault: true,
      skipReason: 'card payment',
    })
    expect(classifySkip('APP STORE REFUND', -12)).toEqual({
      skipByDefault: true,
      skipReason: 'credit or refund',
    })
  })
})

describe('mapSourceCategory', () => {
  it('maps issuer categories onto Bready categories', () => {
    expect(mapSourceCategory('Restaurants')).toBe('dining')
    expect(mapSourceCategory('Groceries')).toBe('groceries')
    expect(mapSourceCategory('Taxis and rideshares')).toBe('transportation')
    expect(mapSourceCategory('Subscriptions')).toBe('subscriptions')
    expect(mapSourceCategory('Bars and nightlife')).toBe('dining')
    expect(mapSourceCategory('Beauty')).toBe('personal-care')
    expect(mapSourceCategory('Entertainment')).toBe('entertainment')
    expect(mapSourceCategory('Other food and drink')).toBe('dining')
    expect(mapSourceCategory('Uncategorized')).toBeNull()
  })
})
