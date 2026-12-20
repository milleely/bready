import { describe, expect, it } from 'vitest'
import { buildImportFingerprint, matchDuplicate, normalizeDescription } from '@/lib/import/fingerprint'

describe('import fingerprinting and dedup', () => {
  it('normalizes descriptions and builds a stable fingerprint', () => {
    expect(normalizeDescription('POS TRADER JOE\'S #123')).toContain('trader joe')
    const first = buildImportFingerprint({
      householdId: 'hh_1',
      date: '2026-11-02',
      amount: 54.2,
      description: 'Trader Joe\'s',
    })
    const second = buildImportFingerprint({
      householdId: 'hh_1',
      date: '2026-11-02T12:00:00.000Z',
      amount: 54.20,
      description: 'TRADER JOE\'S',
    })
    expect(first).toBe(second)
  })

  it('flags exact and fuzzy duplicates against existing expenses', () => {
    const fingerprint = buildImportFingerprint({
      householdId: 'hh_1',
      date: '2026-11-02',
      amount: 18.4,
      description: 'Uber Trip',
    })

    const exact = matchDuplicate(
      { date: '2026-11-02', amount: 18.4, description: 'Uber Trip', fingerprint },
      [{ id: 'e1', date: '2026-11-02', amount: 18.4, description: 'Uber Trip', importFingerprint: fingerprint }]
    )
    expect(exact).toEqual({ kind: 'exact', expenseId: 'e1' })

    const fuzzy = matchDuplicate(
      { date: '2026-11-04', amount: 18.4, description: 'Uber trip downtown', fingerprint: 'other' },
      [{ id: 'e2', date: '2026-11-03', amount: 18.4, description: 'Uber trip downtown SF' }]
    )
    expect(fuzzy.kind).toBe('fuzzy')
    expect(fuzzy.expenseId).toBe('e2')
  })
})
