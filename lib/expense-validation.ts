import { z } from 'zod'
import { categories, type Category } from '@/lib/utils'
import { parseCalendarDate } from '@/lib/dates'

export const categoryValues = categories.map((category) => category.value) as [
  Category,
  ...Category[],
]

export const categorySchema = z.enum(categoryValues)

export const expenseWriteSchema = z.object({
  amount: z.coerce.number().positive('Amount must be a positive number').max(1_000_000),
  category: categorySchema,
  description: z.string().trim().min(1, 'Description is required').max(500),
  date: z.union([z.string().min(1), z.date()]),
  isShared: z.coerce.boolean(),
  userId: z.string().min(1),
})

export type ExpenseWriteInput = z.infer<typeof expenseWriteSchema>

export function parseExpenseWrite(body: unknown) {
  const parsed = expenseWriteSchema.safeParse(body)
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message || 'Invalid expense'
    return { success: false as const, error: message }
  }

  try {
    return {
      success: true as const,
      data: {
        ...parsed.data,
        date: parseCalendarDate(parsed.data.date),
      },
    }
  } catch {
    return { success: false as const, error: 'Invalid date' }
  }
}
