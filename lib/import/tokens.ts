import { createHash, randomBytes } from 'crypto'
import { prisma } from '@/lib/db'

const TOKEN_PREFIX = 'brdy_'

export function hashImportToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function generateImportToken(): { token: string; hash: string; prefix: string } {
  const token = `${TOKEN_PREFIX}${randomBytes(24).toString('hex')}`
  return {
    token,
    hash: hashImportToken(token),
    prefix: token.slice(0, 12),
  }
}

export async function resolveImportToken(authorizationHeader: string | null) {
  if (!authorizationHeader?.startsWith('Bearer ')) {
    return null
  }
  const token = authorizationHeader.slice('Bearer '.length).trim()
  if (!token.startsWith(TOKEN_PREFIX)) {
    return null
  }

  const record = await prisma.importApiToken.findFirst({
    where: {
      tokenHash: hashImportToken(token),
      revokedAt: null,
    },
  })

  if (!record) return null

  await prisma.importApiToken.update({
    where: { id: record.id },
    data: { lastUsedAt: new Date() },
  })

  return record
}
