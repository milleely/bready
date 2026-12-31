const TRANSIENT_PRISMA_CODES = new Set(['P1001', 'P1002', 'P2024'])

const TRANSIENT_MESSAGE_SNIPPETS = [
  "can't reach database server",
  'timed out fetching a new connection',
  'connection timed out',
  'server has closed the connection',
  'econnreset',
  'econnrefused',
  'etimedout',
]

const DEFAULT_RETRY_DELAYS_MS = [300, 800, 1600]

export function withPrismaConnectionTimeouts(
  rawUrl: string | undefined,
  connectTimeoutSeconds = 15,
  poolTimeoutSeconds = 15
): string | undefined {
  if (!rawUrl) return undefined

  const url = rawUrl.trim()
  if (!/^postgres(ql)?:\/\//i.test(url)) return url

  let next = url
  next = appendQueryParamIfMissing(next, 'connect_timeout', String(connectTimeoutSeconds))
  next = appendQueryParamIfMissing(next, 'pool_timeout', String(poolTimeoutSeconds))
  return next
}

export function isTransientDatabaseError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false

  const record = error as {
    name?: unknown
    code?: unknown
    errorCode?: unknown
    message?: unknown
  }

  if (record.name === 'PrismaClientInitializationError') return true

  const code = typeof record.code === 'string'
    ? record.code
    : typeof record.errorCode === 'string'
      ? record.errorCode
      : undefined
  if (code && TRANSIENT_PRISMA_CODES.has(code)) return true

  const message = typeof record.message === 'string' ? record.message.toLowerCase() : ''
  return TRANSIENT_MESSAGE_SNIPPETS.some((snippet) => message.includes(snippet))
}

export async function withDbRetry<T>(
  operation: () => Promise<T>,
  options?: {
    delaysMs?: number[]
    sleep?: (ms: number) => Promise<void>
    onRetry?: (error: unknown, attempt: number, delayMs: number) => void
  }
): Promise<T> {
  const delaysMs = options?.delaysMs ?? DEFAULT_RETRY_DELAYS_MS
  const sleep = options?.sleep ?? defaultSleep
  let attempt = 0

  while (true) {
    try {
      return await operation()
    } catch (error) {
      if (attempt >= delaysMs.length || !isTransientDatabaseError(error)) {
        throw error
      }

      const delayMs = delaysMs[attempt]
      options?.onRetry?.(error, attempt + 1, delayMs)
      attempt += 1
      await sleep(delayMs)
    }
  }
}

function appendQueryParamIfMissing(url: string, name: string, value: string): string {
  const pattern = new RegExp(`[?&]${name}=`)
  if (pattern.test(url)) return url
  return `${url}${url.includes('?') ? '&' : '?'}${name}=${value}`
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}
