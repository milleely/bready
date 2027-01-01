import { prisma } from '@/lib/db'
import { parseCalendarDate, toCalendarDateString } from '@/lib/dates'
import { checkBudgetThreshold } from '@/lib/notifications/budget-alerts'
import { categorizeTransaction, loadCategorizeContext } from './categorize'
import { rulePatternFromDescription } from './category-rules'
import { buildImportFingerprint, matchDuplicate } from './fingerprint'
import { deleteImportFile } from './blob'
import type { ImportSource, ParsedTransaction } from './types'

const PREVIEW_PATH = '/import'

export function previewUrl(importId: string): string {
  return `${PREVIEW_PATH}?id=${encodeURIComponent(importId)}`
}

async function loadExistingExpenses(householdId: string, dates: string[]) {
  if (dates.length === 0) return []
  const sorted = [...dates].sort()
  const start = parseCalendarDate(sorted[0])
  const end = parseCalendarDate(sorted[sorted.length - 1])
  start.setUTCDate(start.getUTCDate() - 2)
  end.setUTCDate(end.getUTCDate() + 2)
  start.setUTCHours(0, 0, 0, 0)
  end.setUTCHours(23, 59, 59, 999)

  return prisma.expense.findMany({
    where: {
      user: { householdId },
      date: { gte: start, lte: end },
    },
    select: {
      id: true,
      date: true,
      amount: true,
      description: true,
      importFingerprint: true,
    },
  })
}

export async function stageImport(options: {
  householdId: string
  sourceType: ImportSource
  createdBy: 'clerk' | 'assistant'
  defaultUserId: string
  defaultShared: boolean
  transactions: ParsedTransaction[]
  warnings?: string[]
  fileName?: string
  fileHash?: string
  blobUrl?: string | null
}) {
  const user = await prisma.user.findFirst({
    where: { id: options.defaultUserId, householdId: options.householdId },
  })
  if (!user) {
    throw new Error('User not found in your household')
  }

  const statementImport = await prisma.statementImport.create({
    data: {
      householdId: options.householdId,
      sourceType: options.sourceType,
      status: 'review',
      fileName: options.fileName,
      fileHash: options.fileHash,
      blobUrl: options.blobUrl ?? null,
      defaultUserId: options.defaultUserId,
      defaultShared: options.defaultShared,
      warningText: options.warnings?.join('\n') || null,
      createdBy: options.createdBy,
    },
  })

  const context = await loadCategorizeContext(options.householdId)
  const existing = await loadExistingExpenses(
    options.householdId,
    options.transactions.map((row) => row.date)
  )

  for (const row of options.transactions) {
    const date = parseCalendarDate(row.date)
    const fingerprint = buildImportFingerprint({
      householdId: options.householdId,
      date,
      amount: row.amount,
      description: row.description,
    })
    const duplicate = matchDuplicate(
      { date, amount: row.amount, description: row.description, fingerprint },
      existing
    )
    const categorized = await categorizeTransaction(
      {
        householdId: options.householdId,
        description: row.description,
        merchant: row.merchant,
        sourceCategory: row.sourceCategory,
      },
      context
    )
    const rule = context.rules.find((item) =>
      `${row.merchant || ''} ${row.description}`.toLowerCase().includes(item.pattern.toLowerCase())
    )

    const skipByDefault = Boolean(row.skipByDefault)
    const exactDuplicate = duplicate.kind === 'exact'

    await prisma.importedTransaction.create({
      data: {
        importId: statementImport.id,
        date,
        amount: row.amount,
        description: row.description,
        merchant: row.merchant,
        accountLast4: row.accountLast4?.slice(-4),
        category: categorized.category,
        categorySource: categorized.source,
        needsReview: categorized.needsReview || duplicate.kind === 'fuzzy',
        userId: rule?.userId || options.defaultUserId,
        isShared: rule?.isShared ?? options.defaultShared,
        included: !skipByDefault && !exactDuplicate,
        skipReason: exactDuplicate ? 'exact duplicate' : row.skipReason,
        duplicateKind: duplicate.kind,
        duplicateOfExpenseId: duplicate.expenseId,
        fingerprint,
        rawJson: JSON.stringify(row.raw ?? {}),
      },
    })
  }

  return prisma.statementImport.findUniqueOrThrow({
    where: { id: statementImport.id },
    include: { transactions: { orderBy: { date: 'asc' } } },
  })
}

export async function getHouseholdImport(householdId: string, importId: string) {
  return prisma.statementImport.findFirst({
    where: { id: importId, householdId },
    include: { transactions: { orderBy: [{ date: 'asc' }, { createdAt: 'asc' }] } },
  })
}

export async function updateImportedTransaction(options: {
  householdId: string
  importId: string
  transactionId: string
  patch: {
    date?: string
    amount?: number
    description?: string
    category?: string
    userId?: string
    isShared?: boolean
    included?: boolean
  }
}) {
  const statementImport = await prisma.statementImport.findFirst({
    where: { id: options.importId, householdId: options.householdId },
  })
  if (!statementImport || statementImport.status !== 'review') {
    throw new Error('Import is not available for review')
  }

  const existing = await prisma.importedTransaction.findFirst({
    where: { id: options.transactionId, importId: options.importId },
  })
  if (!existing) {
    throw new Error('Transaction not found')
  }

  if (options.patch.userId) {
    const user = await prisma.user.findFirst({
      where: { id: options.patch.userId, householdId: options.householdId },
    })
    if (!user) throw new Error('User not found in your household')
  }

  const nextDescription = options.patch.description ?? existing.description
  const nextDate = options.patch.date ? parseCalendarDate(options.patch.date) : existing.date
  const nextAmount = options.patch.amount ?? existing.amount
  const fingerprint = buildImportFingerprint({
    householdId: options.householdId,
    date: nextDate,
    amount: nextAmount,
    description: nextDescription,
  })

  const updated = await prisma.importedTransaction.update({
    where: { id: existing.id },
    data: {
      date: nextDate,
      amount: nextAmount,
      description: nextDescription,
      category: options.patch.category ?? existing.category,
      userId: options.patch.userId ?? existing.userId,
      isShared: options.patch.isShared ?? existing.isShared,
      included: options.patch.included ?? existing.included,
      fingerprint,
      needsReview: options.patch.category ? false : existing.needsReview,
      categorySource: options.patch.category ? 'review' : existing.categorySource,
    },
  })

  if (options.patch.category && options.patch.category !== existing.category) {
    const pattern = rulePatternFromDescription(nextDescription)
    if (pattern) {
      await prisma.categoryRule.upsert({
        where: {
          householdId_pattern: {
            householdId: options.householdId,
            pattern,
          },
        },
        create: {
          householdId: options.householdId,
          pattern,
          category: options.patch.category,
          userId: updated.userId,
          isShared: updated.isShared,
        },
        update: {
          category: options.patch.category,
          userId: updated.userId,
          isShared: updated.isShared,
        },
      })
    }
  }

  return updated
}

export async function commitImport(householdId: string, importId: string) {
  const statementImport = await getHouseholdImport(householdId, importId)
  if (!statementImport) throw new Error('Import not found')
  if (statementImport.status !== 'review') throw new Error('Import is not awaiting review')

  const included = statementImport.transactions.filter((row) => row.included)
  const createdIds: string[] = []

  for (const row of included) {
    const fingerprintTaken = await prisma.expense.findUnique({
      where: { importFingerprint: row.fingerprint },
    })
    if (fingerprintTaken) {
      await prisma.importedTransaction.update({
        where: { id: row.id },
        data: { included: false, skipReason: 'exact duplicate', duplicateKind: 'exact', duplicateOfExpenseId: fingerprintTaken.id },
      })
      continue
    }

    const expense = await prisma.expense.create({
      data: {
        amount: row.amount,
        category: row.category,
        description: row.description,
        date: row.date,
        isShared: row.isShared,
        userId: row.userId,
        importId: statementImport.id,
        importFingerprint: row.fingerprint,
      },
    })
    createdIds.push(expense.id)
    await prisma.importedTransaction.update({
      where: { id: row.id },
      data: { createdExpenseId: expense.id },
    })
    checkBudgetThreshold(expense).catch((err) => {
      console.error('[import] Budget alert failed:', err)
    })
  }

  await prisma.statementImport.update({
    where: { id: statementImport.id },
    data: { status: 'committed', committedAt: new Date() },
  })

  await deleteImportFile(statementImport.blobUrl)
  await prisma.statementImport.update({
    where: { id: statementImport.id },
    data: { blobUrl: null },
  })

  const months = [...new Set(included.map((row) => toCalendarDateString(row.date).slice(0, 7)))]

  return {
    createdCount: createdIds.length,
    months,
    previewUrl: previewUrl(statementImport.id),
  }
}

export async function discardImport(householdId: string, importId: string) {
  const statementImport = await prisma.statementImport.findFirst({
    where: { id: importId, householdId },
  })
  if (!statementImport) throw new Error('Import not found')
  if (statementImport.status !== 'review') {
    throw new Error('Only staged imports can be discarded')
  }

  await prisma.statementImport.delete({
    where: { id: statementImport.id },
  })
  await deleteImportFile(statementImport.blobUrl)

  return { discarded: true }
}

export async function deleteImportedTransaction(
  householdId: string,
  importId: string,
  transactionId: string
) {
  const statementImport = await prisma.statementImport.findFirst({
    where: { id: importId, householdId },
  })
  if (!statementImport) throw new Error('Import not found')
  if (statementImport.status !== 'review') {
    throw new Error('Import is not available for review')
  }

  const existing = await prisma.importedTransaction.findFirst({
    where: { id: transactionId, importId },
  })
  if (!existing) throw new Error('Transaction not found')

  await prisma.importedTransaction.delete({
    where: { id: existing.id },
  })

  return { deleted: true }
}

export async function undoImport(householdId: string, importId: string) {
  const statementImport = await getHouseholdImport(householdId, importId)
  if (!statementImport) throw new Error('Import not found')
  if (statementImport.status !== 'committed') throw new Error('Only committed imports can be undone')

  const deleted = await prisma.expense.deleteMany({
    where: {
      importId: statementImport.id,
      user: { householdId },
    },
  })

  await prisma.statementImport.update({
    where: { id: statementImport.id },
    data: { status: 'undone' },
  })

  return { deletedCount: deleted.count }
}
