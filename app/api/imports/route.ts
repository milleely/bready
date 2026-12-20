import { NextRequest, NextResponse } from 'next/server'
import { getHouseholdId } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { ingestFile, normalizeJsonTransactions } from '@/lib/import/ingest'
import { stageImport, previewUrl } from '@/lib/import/pipeline'
import { storeImportFile } from '@/lib/import/blob'

export const runtime = 'nodejs'
export const maxDuration = 60

export async function GET() {
  try {
    const householdId = await getHouseholdId()
    if (householdId instanceof NextResponse) return householdId

    const imports = await prisma.statementImport.findMany({
      where: { householdId },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: { _count: { select: { transactions: true } } },
    })

    return NextResponse.json(imports)
  } catch (error) {
    console.error('[imports] list failed:', error instanceof Error ? error.message : 'unknown')
    return NextResponse.json({ error: 'Failed to list imports' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const householdId = await getHouseholdId()
    if (householdId instanceof NextResponse) return householdId

    const contentType = request.headers.get('content-type') || ''
    let defaultUserId = ''
    let defaultShared = false
    let sourceType: 'csv' | 'pdf' | 'image' | 'json' = 'csv'
    let transactions
    let warnings: string[] = []
    let fileName: string | undefined
    let fileHash: string | undefined
    let blobUrl: string | null = null

    if (contentType.includes('multipart/form-data')) {
      const form = await request.formData()
      const file = form.get('file')
      defaultUserId = String(form.get('userId') || '')
      defaultShared = String(form.get('isShared') || '') === 'true'
      if (!(file instanceof File)) {
        return NextResponse.json({ error: 'file is required' }, { status: 400 })
      }
      const buffer = Buffer.from(await file.arrayBuffer())
      const ingested = await ingestFile({
        buffer,
        filename: file.name,
        mimeType: file.type,
      })
      sourceType = ingested.source
      transactions = ingested.transactions
      warnings = ingested.warnings
      fileName = file.name
      fileHash = ingested.fileHash
      blobUrl = await storeImportFile(file.name, buffer, file.type || 'application/octet-stream')
    } else {
      const body = await request.json()
      defaultUserId = String(body.userId || '')
      defaultShared = Boolean(body.isShared)
      const parsed = normalizeJsonTransactions(body.transactions)
      sourceType = 'json'
      transactions = parsed.transactions
      warnings = parsed.warnings
    }

    if (!defaultUserId) {
      const owner = await prisma.user.findFirst({
        where: { householdId, isOwner: true },
      })
      defaultUserId = owner?.id || ''
    }

    if (!defaultUserId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 })
    }

    if (transactions.length === 0) {
      return NextResponse.json(
        { error: 'No transactions could be parsed from this upload', warnings },
        { status: 400 }
      )
    }

    const staged = await stageImport({
      householdId,
      sourceType,
      createdBy: 'clerk',
      defaultUserId,
      defaultShared,
      transactions,
      warnings,
      fileName,
      fileHash,
      blobUrl,
    })

    return NextResponse.json({
      import: staged,
      previewUrl: previewUrl(staged.id),
    }, { status: 201 })
  } catch (error) {
    console.error('[imports] create failed:', error instanceof Error ? error.message : 'unknown')
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to create import' },
      { status: 500 }
    )
  }
}
