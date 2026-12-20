# Statement import and production migration baseline

Production previously deployed with `prisma db push --accept-data-loss`. The checked-in Prisma migrations were stale and partly SQLite-oriented, so this change replaces them with:

1. `prisma/migrations/20251219120000_baseline_current_schema` — the schema that already exists in production
2. `prisma/migrations/20251219130000_statement_import` — additive import tables and optional `Expense` columns

Old migration folders are kept in `prisma/migrations_legacy/` for history only.

## One-time production steps (before the first `migrate deploy`)

Take a Neon backup first.

Then mark the baseline as already applied, without running its `CREATE TABLE` statements against the live database:

```bash
# Use the production DATABASE_URL. Do not run migrate deploy until this succeeds.
npx prisma migrate resolve --applied 20251219120000_baseline_current_schema
```

If `_prisma_migrations` still contains the old SQLite-era migration names, leave those rows in place. Prisma only applies folders currently under `prisma/migrations/`. After the baseline is marked applied, `prisma migrate deploy` applies only `20251219130000_statement_import`.

Do **not** run `prisma db push --accept-data-loss`.

Preview and development Vercel environments currently share the production `DATABASE_URL`. `scripts/vercel-migrate.mjs` therefore runs `prisma migrate deploy` only when `VERCEL_ENV=production`. Preview builds skip migration so they cannot change live monthly data.

The first production deploy after merge will fail with Prisma P3005 until the baseline resolve command above has been run.

## Assistant upload

Create a token in Settings. Send:

```bash
curl -X POST "$BREADY_URL/api/v1/imports" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@statement.csv"
```

The API stages rows and returns a preview URL. It does not write `Expense` rows until the owner reviews and commits in Bready.
