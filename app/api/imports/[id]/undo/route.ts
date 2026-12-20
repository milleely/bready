import { NextRequest, NextResponse } from 'next/server'
import { getHouseholdId } from '@/lib/auth'
import { undoImport } from '@/lib/import/pipeline'

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const householdId = await getHouseholdId()
    if (householdId instanceof NextResponse) return householdId

    const { id } = await params
    const result = await undoImport(householdId, id)
    return NextResponse.json(result)
  } catch (error) {
    console.error('[imports] undo failed:', error instanceof Error ? error.message : 'unknown')
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to undo import' },
      { status: 400 }
    )
  }
}
