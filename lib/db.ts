import { PrismaClient } from '@prisma/client'
import { withDbRetry, withPrismaConnectionTimeouts } from './db-connection'

function createPrismaClient() {
  const url = withPrismaConnectionTimeouts(process.env.DATABASE_URL)
  const client = url
    ? new PrismaClient({
        datasources: {
          db: { url },
        },
      })
    : new PrismaClient()

  return client.$extends({
    query: {
      async $allOperations({ args, query }) {
        let shouldReconnect = false

        return withDbRetry(
          async () => {
            if (shouldReconnect) {
              await client.$connect().catch(() => undefined)
            }

            try {
              return await query(args)
            } catch (error) {
              shouldReconnect = true
              throw error
            }
          },
          {
            onRetry: (error, attempt, delayMs) => {
              const message = error instanceof Error ? error.message : 'Unknown database error'
              console.warn(
                `[db] Transient connection error, retrying attempt ${attempt} in ${delayMs}ms: ${message}`
              )
            },
          }
        )
      },
    },
  })
}

type AppPrismaClient = ReturnType<typeof createPrismaClient>

const globalForPrisma = globalThis as unknown as {
  prisma: AppPrismaClient | undefined
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
