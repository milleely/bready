import { NextRequest, NextResponse } from 'next/server'
import { getHouseholdId } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { generateImportToken } from '@/lib/import/tokens'

export async function GET() {
  try {
    const householdId = await getHouseholdId()
    if (householdId instanceof NextResponse) return householdId

    const tokens = await prisma.importApiToken.findMany({
      where: { householdId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        tokenPrefix: true,
        lastUsedAt: true,
        revokedAt: true,
        createdAt: true,
      },
    })

    return NextResponse.json(tokens)
  } catch (error) {
    console.error('[import-tokens] list failed:', error instanceof Error ? error.message : 'unknown')
    return NextResponse.json({ error: 'Failed to list tokens' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const householdId = await getHouseholdId()
    if (householdId instanceof NextResponse) return householdId

    const body = await request.json().catch(() => ({}))
    const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : 'Assistant token'
    const generated = generateImportToken()

    const record = await prisma.importApiToken.create({
      data: {
        householdId,
        name,
        tokenHash: generated.hash,
        tokenPrefix: generated.prefix,
      },
    })

    return NextResponse.json({
      id: record.id,
      name: record.name,
      tokenPrefix: record.tokenPrefix,
      createdAt: record.createdAt,
      token: generated.token,
    }, { status: 201 })
  } catch (error) {
    console.error('[import-tokens] create failed:', error instanceof Error ? error.message : 'unknown')
    return NextResponse.json({ error: 'Failed to create token' }, { status: 500 })
  }
}
