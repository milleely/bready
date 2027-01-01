import { describe, expect, it } from 'vitest'
import { mapSourceCategory, matchCategoryRule, matchHistoricalCategory, matchKeywordCategory } from '@/lib/import/category-rules'

describe('category rule matching', () => {
  it('prefers the longest matching household rule', () => {
    const match = matchCategoryRule('Trader Joe\'s market', [
      { pattern: 'trader', category: 'shopping' },
      { pattern: 'trader joe', category: 'groceries' },
    ])
    expect(match?.category).toBe('groceries')
  })

  it('matches historical descriptions and keyword fallbacks', () => {
    expect(matchHistoricalCategory('Netflix.com', [
      { description: 'Netflix.com', category: 'subscriptions' },
    ])).toBe('subscriptions')
    expect(matchKeywordCategory('STARBUCKS STORE 123')).toBe('dining')
  })

  it('maps issuer category labels and ignores uncategorized values', () => {
    expect(mapSourceCategory('Taxis and rideshares')).toBe('transportation')
    expect(mapSourceCategory('Uncategorized')).toBeNull()
  })
})
