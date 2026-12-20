import { NextRequest, NextResponse } from 'next/server'
import { getHouseholdId } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const householdId = await getHouseholdId()
    if (householdId instanceof NextResponse) return householdId

    const { id } = await params
    const token = await prisma.importApiToken.findFirst({
      where: { id, householdId },
    })
    if (!token) {
      return NextResponse.json({ error: 'Token not found' }, { status: 404 })
    }

    await prisma.importApiToken.update({
      where: { id },
      data: { revokedAt: new Date() },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[import-tokens] revoke failed:', error instanceof Error ? error.message : 'unknown')
    return NextResponse.json({ error: 'Failed to revoke token' }, { status: 500 })
  }
}
