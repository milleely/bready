import { describe, expect, it, vi } from 'vitest'
import {
  isTransientDatabaseError,
  withDbRetry,
  withPrismaConnectionTimeouts,
} from '@/lib/db-connection'

describe('withPrismaConnectionTimeouts', () => {
  it('adds Neon-friendly timeouts when they are missing', () => {
    expect(
      withPrismaConnectionTimeouts(
        'postgresql://user:pass@ep-example-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require'
      )
    ).toBe(
      'postgresql://user:pass@ep-example-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require&connect_timeout=15&pool_timeout=15'
    )
  })

  it('leaves existing timeout values unchanged', () => {
    const url =
      'postgresql://user:pass@localhost:5432/bready?connect_timeout=30&pool_timeout=20'
    expect(withPrismaConnectionTimeouts(url)).toBe(url)
  })

  it('does not rewrite non-Postgres URLs', () => {
    expect(withPrismaConnectionTimeouts('file:./dev.db')).toBe('file:./dev.db')
  })
})

describe('isTransientDatabaseError', () => {
  it('detects Prisma initialization and reachability failures', () => {
    const initError = new Error(
      "Can't reach database server at `ep-example-pooler.us-east-1.aws.neon.tech:5432`"
    )
    initError.name = 'PrismaClientInitializationError'

    expect(isTransientDatabaseError(initError)).toBe(true)
    expect(isTransientDatabaseError({ code: 'P1001', message: 'unreachable' })).toBe(true)
    expect(isTransientDatabaseError({ code: 'P2002', message: 'Unique constraint failed' })).toBe(
      false
    )
  })
})

describe('withDbRetry', () => {
  it('retries transient failures and then succeeds', async () => {
    const operation = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce({ code: 'P1001', message: "Can't reach database server" })
      .mockResolvedValueOnce('ok')
    const sleep = vi.fn(async () => undefined)

    await expect(withDbRetry(operation, { delaysMs: [25], sleep })).resolves.toBe('ok')
    expect(operation).toHaveBeenCalledTimes(2)
    expect(sleep).toHaveBeenCalledWith(25)
  })

  it('does not retry non-transient errors', async () => {
    const operation = vi
      .fn<() => Promise<string>>()
      .mockRejectedValue({ code: 'P2002', message: 'Unique constraint failed' })

    await expect(withDbRetry(operation, { delaysMs: [25], sleep: async () => undefined })).rejects.toEqual(
      { code: 'P2002', message: 'Unique constraint failed' }
    )
    expect(operation).toHaveBeenCalledTimes(1)
  })
})
