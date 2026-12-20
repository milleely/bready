import { describe, expect, it } from 'vitest'
import { parseExpenseWrite } from '@/lib/expense-validation'
import { monthDateBounds, parseCalendarDate, parseDateBound, toCalendarDateString } from '@/lib/dates'

describe('expense Zod validation', () => {
  it('accepts a valid expense and stores the calendar date at UTC noon', () => {
    const parsed = parseExpenseWrite({
      amount: '12.50',
      category: 'groceries',
      description: 'Market',
      date: '2026-11-02',
      isShared: false,
      userId: 'user_1',
    })
    expect(parsed.success).toBe(true)
    if (parsed.success) {
      expect(parsed.data.category).toBe('groceries')
      expect(parsed.data.date.toISOString()).toBe('2026-11-02T12:00:00.000Z')
    }
  })

  it('rejects unknown categories', () => {
    const parsed = parseExpenseWrite({
      amount: 10,
      category: 'pets',
      description: 'Food',
      date: '2026-11-02',
      isShared: false,
      userId: 'user_1',
    })
    expect(parsed.success).toBe(false)
  })
})

describe('calendar date helpers', () => {
  it('keeps month bounds on the civil month', () => {
    expect(monthDateBounds('2026-11')).toEqual({ startDate: '2026-11-01', endDate: '2026-11-30' })
    expect(toCalendarDateString(parseCalendarDate('2026-11-02'))).toBe('2026-11-02')
    expect(parseDateBound('2026-11-30', 'end').toISOString()).toBe('2026-11-30T23:59:59.999Z')
  })
})
