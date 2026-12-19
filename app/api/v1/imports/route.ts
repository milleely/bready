import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { rateLimit } from '@/lib/rate-limit'
import { ingestFile, normalizeJsonTransactions } from '@/lib/import/ingest'
import { previewUrl, stageImport } from '@/lib/import/pipeline'
import { storeImportFile } from '@/lib/import/blob'
import { resolveImportToken } from '@/lib/import/tokens'

export const runtime = 'nodejs'
export const maxDuration = 60

export async function POST(request: NextRequest) {
  try {
    const token = await resolveImportToken(request.headers.get('authorization'))
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const limit = rateLimit(`import-token:${token.id}`, 30, 15 * 60 * 1000)
    if (!limit.success) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })
    }

    const householdId = token.householdId
    const contentType = request.headers.get('content-type') || ''
    let defaultUserId = ''
    let defaultShared = false
    let sourceType: 'csv' | 'pdf' | 'image' | 'json' = 'json'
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
      return NextResponse.json({ error: 'No household owner found' }, { status: 400 })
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
      createdBy: 'assistant',
      defaultUserId,
      defaultShared,
      transactions,
      warnings,
      fileName,
      fileHash,
      blobUrl,
    })

    const origin = request.nextUrl.origin
    return NextResponse.json({
      importId: staged.id,
      status: staged.status,
      transactionCount: staged.transactions.length,
      previewUrl: `${origin}${previewUrl(staged.id)}`,
      warnings,
    }, { status: 201 })
  } catch (error) {
    console.error('[v1/imports] failed:', error instanceof Error ? error.message : 'unknown')
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to create import' },
      { status: 500 }
    )
  }
}
