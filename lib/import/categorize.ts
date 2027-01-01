import { prisma } from '@/lib/db'
import { getOpenAIClient } from '@/lib/openai'
import { categories, type Category } from '@/lib/utils'
import { z } from 'zod'
import {
  isKnownCategory,
  matchCategoryRule,
  matchHistoricalCategory,
  mapSourceCategory,
  matchKeywordCategory,
  type CategoryRuleMatch,
  type HistoricalExpenseExample,
} from './category-rules'

const suggestionSchema = z.object({
  category: z.string(),
})

export interface CategorizeInput {
  householdId: string
  description: string
  merchant?: string
  sourceCategory?: string
}

export interface CategorizeResult {
  category: Category
  source: 'rule' | 'history' | 'keyword' | 'issuer' | 'model' | 'fallback'
  needsReview: boolean
}

async function loadHouseholdContext(householdId: string): Promise<{
  rules: CategoryRuleMatch[]
  history: HistoricalExpenseExample[]
}> {
  const [rules, history] = await Promise.all([
    prisma.categoryRule.findMany({
      where: { householdId },
      select: { pattern: true, category: true, userId: true, isShared: true },
    }),
    prisma.expense.findMany({
      where: { user: { householdId } },
      select: { description: true, category: true },
      orderBy: { date: 'desc' },
      take: 400,
    }),
  ])

  return { rules, history }
}

async function suggestWithModel(description: string, examples: HistoricalExpenseExample[]): Promise<Category | null> {
  const client = getOpenAIClient()
  if (!client) return null

  const allowed = categories.map((category) => category.value).join(', ')
  const sample = examples.slice(0, 25).map((row) => `${row.description} => ${row.category}`).join('\n')

  try {
    const response = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `Assign one Bready category. Allowed values: ${allowed}. Reply with JSON {"category":"..."}.`,
        },
        {
          role: 'user',
          content: `Transaction: ${description}\nRecent labeled examples:\n${sample || '(none)'}`,
        },
      ],
    })
    const raw = response.choices[0]?.message?.content
    if (!raw) return null
    const parsed = suggestionSchema.safeParse(JSON.parse(raw))
    if (!parsed.success || !isKnownCategory(parsed.data.category)) return null
    return parsed.data.category
  } catch (error) {
    console.error('[import] category suggestion failed:', error instanceof Error ? error.message : 'unknown')
    return null
  }
}

export async function categorizeTransaction(
  input: CategorizeInput,
  context?: { rules: CategoryRuleMatch[]; history: HistoricalExpenseExample[] }
): Promise<CategorizeResult> {
  const { rules, history } = context ?? await loadHouseholdContext(input.householdId)
  const text = `${input.merchant || ''} ${input.description}`.trim()

  const rule = matchCategoryRule(text, rules)
  if (rule && isKnownCategory(rule.category)) {
    return { category: rule.category, source: 'rule', needsReview: false }
  }

  const historical = matchHistoricalCategory(text, history)
  if (historical) {
    return { category: historical, source: 'history', needsReview: false }
  }

  const issuer = mapSourceCategory(input.sourceCategory)
  if (issuer) {
    return { category: issuer, source: 'issuer', needsReview: false }
  }

  const keyword = matchKeywordCategory(text)
  if (keyword) {
    return { category: keyword, source: 'keyword', needsReview: false }
  }

  const modeled = await suggestWithModel(text, history)
  if (modeled) {
    return { category: modeled, source: 'model', needsReview: modeled === 'other' }
  }

  return { category: 'other', source: 'fallback', needsReview: true }
}

export async function loadCategorizeContext(householdId: string) {
  return loadHouseholdContext(householdId)
}
