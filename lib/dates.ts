/**
 * Calendar-date helpers.
 *
 * Expense dates are civil dates (YYYY-MM-DD), not instants. Parsing a date-only
 * string with `new Date("YYYY-MM-DD")` yields UTC midnight, and converting a
 * local midnight through `toISOString()` can shift the calendar day. These
 * helpers keep storage, filtering, and display on the same UTC calendar day.
 */

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/
const MONTH_ONLY = /^\d{4}-\d{2}$/

export function isDateOnly(value: string): boolean {
  return DATE_ONLY.test(value)
}

export function isMonthOnly(value: string): boolean {
  return MONTH_ONLY.test(value)
}

/** Format a Date or ISO string as YYYY-MM-DD using the UTC calendar day. */
export function toCalendarDateString(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) {
    throw new Error('Invalid date')
  }
  return date.toISOString().slice(0, 10)
}

/**
 * Parse a calendar date into a Date stored at 12:00 UTC so timezone offsets
 * cannot move the civil day.
 */
export function parseCalendarDate(value: string | Date): Date {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      throw new Error('Invalid date')
    }
    return parseCalendarDate(toCalendarDateString(value))
  }

  const trimmed = value.trim()
  if (DATE_ONLY.test(trimmed)) {
    return new Date(`${trimmed}T12:00:00.000Z`)
  }

  const parsed = new Date(trimmed)
  if (Number.isNaN(parsed.getTime())) {
    throw new Error('Invalid date')
  }
  return parseCalendarDate(toCalendarDateString(parsed))
}

/** Inclusive UTC bounds for a date-only or ISO start/end filter. */
export function parseDateBound(value: string, bound: 'start' | 'end'): Date {
  const trimmed = value.trim()
  if (DATE_ONLY.test(trimmed)) {
    return bound === 'start'
      ? new Date(`${trimmed}T00:00:00.000Z`)
      : new Date(`${trimmed}T23:59:59.999Z`)
  }
  const parsed = new Date(trimmed)
  if (Number.isNaN(parsed.getTime())) {
    throw new Error('Invalid date')
  }
  return parsed
}

export function monthDateBounds(month: string): { startDate: string; endDate: string } {
  if (!MONTH_ONLY.test(month)) {
    throw new Error('Invalid month')
  }
  const [year, monthNum] = month.split('-').map(Number)
  const lastDay = new Date(Date.UTC(year, monthNum, 0)).getUTCDate()
  return {
    startDate: `${month}-01`,
    endDate: `${month}-${String(lastDay).padStart(2, '0')}`,
  }
}

export function currentMonthString(now: Date = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export function todayCalendarDate(now: Date = new Date()): string {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function monthFromCalendarDate(value: Date | string): string {
  return toCalendarDateString(value).slice(0, 7)
}
