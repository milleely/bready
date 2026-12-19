import { NextRequest, NextResponse } from 'next/server'
import { getHouseholdId } from '@/lib/auth'
import { getHouseholdImport } from '@/lib/import/pipeline'
import { previewUrl } from '@/lib/import/pipeline'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const householdId = await getHouseholdId()
    if (householdId instanceof NextResponse) return householdId

    const { id } = await params
    const statementImport = await getHouseholdImport(householdId, id)
    if (!statementImport) {
      return NextResponse.json({ error: 'Import not found' }, { status: 404 })
    }

    return NextResponse.json({
      import: statementImport,
      previewUrl: previewUrl(statementImport.id),
    })
  } catch (error) {
    console.error('[imports] get failed:', error instanceof Error ? error.message : 'unknown')
    return NextResponse.json({ error: 'Failed to load import' }, { status: 500 })
  }
}
