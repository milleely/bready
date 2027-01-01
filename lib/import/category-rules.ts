import { categories, type Category } from '@/lib/utils'
import { normalizeDescription } from './fingerprint'

export interface CategoryRuleMatch {
  pattern: string
  category: string
  userId?: string | null
  isShared?: boolean | null
}

export interface HistoricalExpenseExample {
  description: string
  category: string
}

const KEYWORD_MAP: Array<{ category: Category; keywords: string[] }> = [
  { category: 'groceries', keywords: ['grocery', 'safeway', 'kroger', 'trader joe', 'whole foods', 'aldi', 'costco', 'walmart grocery'] },
  { category: 'dining', keywords: ['restaurant', 'cafe', 'coffee', 'starbucks', 'doordash', 'uber eats', 'mcdonald', 'chipotle'] },
  { category: 'transportation', keywords: ['uber', 'lyft', 'shell', 'chevron', 'exxon', 'gas', 'parking', 'transit', 'metro'] },
  { category: 'utilities', keywords: ['electric', 'water', 'internet', 'comcast', 'verizon', 'at&t', 'utility'] },
  { category: 'subscriptions', keywords: ['netflix', 'spotify', 'hulu', 'disney', 'apple.com/bill', 'subscription'] },
  { category: 'healthcare', keywords: ['pharmacy', 'cvs', 'walgreens', 'clinic', 'dental', 'hospital'] },
  { category: 'rent', keywords: ['rent', 'landlord', 'apartment'] },
  { category: 'travel', keywords: ['airline', 'hotel', 'airbnb', 'united', 'delta', 'marriott'] },
  { category: 'shopping', keywords: ['amazon', 'target', 'nike', 'mall'] },
  { category: 'entertainment', keywords: ['cinema', 'theater', 'steam', 'playstation'] },
  { category: 'personal-care', keywords: ['salon', 'barber', 'sephora'] },
  { category: 'gifts', keywords: ['gift'] },
  { category: 'home-maintenance', keywords: ['hardware', 'home depot', 'lowe'] },
]

export function isKnownCategory(value: string): value is Category {
  return categories.some((category) => category.value === value)
}

export function matchCategoryRule(description: string, rules: CategoryRuleMatch[]): CategoryRuleMatch | null {
  const normalized = normalizeDescription(description)
  const sorted = [...rules].sort((a, b) => b.pattern.length - a.pattern.length)
  for (const rule of sorted) {
    const pattern = normalizeDescription(rule.pattern)
    if (pattern && normalized.includes(pattern) && isKnownCategory(rule.category)) {
      return rule
    }
  }
  return null
}

export function matchHistoricalCategory(
  description: string,
  history: HistoricalExpenseExample[]
): Category | null {
  const normalized = normalizeDescription(description)
  if (!normalized) return null

  const exact = history.find((row) => normalizeDescription(row.description) === normalized && isKnownCategory(row.category))
  if (exact && isKnownCategory(exact.category)) return exact.category

  const contains = history.find((row) => {
    const other = normalizeDescription(row.description)
    return other.length >= 4 && (normalized.includes(other) || other.includes(normalized)) && isKnownCategory(row.category)
  })
  if (contains && isKnownCategory(contains.category)) return contains.category

  return null
}

const SOURCE_CATEGORY_MAP: Record<string, Category> = {
  groceries: 'groceries',
  grocery: 'groceries',
  restaurants: 'dining',
  restaurant: 'dining',
  dining: 'dining',
  'dining out': 'dining',
  'bars and nightlife': 'dining',
  'other food and drink': 'dining',
  'food and drink': 'dining',
  'taxis and rideshares': 'transportation',
  taxi: 'transportation',
  transportation: 'transportation',
  rideshare: 'transportation',
  subscriptions: 'subscriptions',
  subscription: 'subscriptions',
  entertainment: 'entertainment',
  beauty: 'personal-care',
  'personal care': 'personal-care',
  shopping: 'shopping',
  travel: 'travel',
  healthcare: 'healthcare',
  utilities: 'utilities',
  rent: 'rent',
  gifts: 'gifts',
  'home maintenance': 'home-maintenance',
}

export function mapSourceCategory(value: string | undefined | null): Category | null {
  if (!value) return null
  const key = value.trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ')
  if (!key || key === 'uncategorized' || key === 'other') return null
  const mapped = SOURCE_CATEGORY_MAP[key]
  return mapped && mapped !== 'other' ? mapped : null
}

export function matchKeywordCategory(description: string): Category | null {
  const normalized = normalizeDescription(description)
  for (const entry of KEYWORD_MAP) {
    if (entry.keywords.some((keyword) => normalized.includes(normalizeDescription(keyword)))) {
      return entry.category
    }
  }
  return null
}

export function rulePatternFromDescription(description: string): string {
  const normalized = normalizeDescription(description)
  return normalized.split(' ').slice(0, 4).join(' ') || normalized
}
