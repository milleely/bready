import { NextRequest, NextResponse } from 'next/server'
import { getHouseholdId } from '@/lib/auth'
import { commitImport } from '@/lib/import/pipeline'

export const runtime = 'nodejs'

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const householdId = await getHouseholdId()
    if (householdId instanceof NextResponse) return householdId

    const { id } = await params
    const result = await commitImport(householdId, id)
    return NextResponse.json(result)
  } catch (error) {
    console.error('[imports] commit failed:', error instanceof Error ? error.message : 'unknown')
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to commit import' },
      { status: 400 }
    )
  }
}
