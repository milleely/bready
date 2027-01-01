import { NextRequest, NextResponse } from 'next/server'
import { getHouseholdId } from '@/lib/auth'
import { deleteImportedTransaction, updateImportedTransaction } from '@/lib/import/pipeline'
import { categorySchema } from '@/lib/expense-validation'
import { z } from 'zod'

const patchSchema = z.object({
  date: z.string().optional(),
  amount: z.coerce.number().positive().optional(),
  description: z.string().trim().min(1).max(500).optional(),
  category: categorySchema.optional(),
  userId: z.string().optional(),
  isShared: z.boolean().optional(),
  included: z.boolean().optional(),
})

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; transactionId: string }> }
) {
  try {
    const householdId = await getHouseholdId()
    if (householdId instanceof NextResponse) return householdId

    const { id, transactionId } = await params
    const body = await request.json()
    const parsed = patchSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid update' }, { status: 400 })
    }

    const updated = await updateImportedTransaction({
      householdId,
      importId: id,
      transactionId,
      patch: parsed.data,
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error('[imports] patch failed:', error instanceof Error ? error.message : 'unknown')
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to update transaction' },
      { status: 400 }
    )
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; transactionId: string }> }
) {
  try {
    const householdId = await getHouseholdId()
    if (householdId instanceof NextResponse) return householdId

    const { id, transactionId } = await params
    const result = await deleteImportedTransaction(householdId, id, transactionId)
    return NextResponse.json(result)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to remove transaction'
    const status = message === 'Import not found' || message === 'Transaction not found' ? 404 : 400
    console.error('[imports] delete row failed:', message)
    return NextResponse.json({ error: message }, { status })
  }
}
