import { execSync } from 'node:child_process'

const vercelEnv = process.env.VERCEL_ENV || 'development'

// Preview/development currently share the production Neon DATABASE_URL.
// Running migrate deploy there would either fail with P3005 or apply schema
// changes to live monthly data before the PR is merged.
if (vercelEnv !== 'production') {
  console.log(`[vercel-migrate] Skipping prisma migrate deploy for VERCEL_ENV=${vercelEnv}`)
  process.exit(0)
}

console.log('[vercel-migrate] Running prisma migrate deploy for production')
execSync('npx prisma migrate deploy', { stdio: 'inherit' })
