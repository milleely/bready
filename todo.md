# Bready — Active Todo

> **ACTIVE SOURCE OF TRUTH.** Detailed history of completed work archived at `/docs/archived/TODO_HISTORY_2026-05.md`. Shipped feature notes live in `/docs/CHANGELOG_V2_DASHBOARD.md` and `/docs/CHANGELOG_NET_WORTH.md`.

## Shipped (one-line recap)

- ✅ Re-added 3 of 4 removed categories (2026-09-30): restored `personal-care` (✨ #e91e63), `gifts` (🎁 #ec407a) and `home-maintenance` (🔧 #757575) to `lib/utils.ts` with their original colors/icons/positions, recovered verbatim from commit `75f4da5`. `pets` deliberately left out — it held 0 expenses in the entire history (the 31/16/16 split accounts for all 63 reassigned rows), so it was dead weight. Also restored each to its prior 50/30/20 bucket in `lib/networth/category-mapping.ts`: `home-maintenance` → **needs**, `personal-care`/`gifts` → **wants**.
  - ⚠️ This does **not** recover the 63 expenses overwritten to `other` on 2026-06-19 — those rows stay `other` and still count as Wants. Re-adding only affects newly created expenses. Reassigning the historical rows would be a separate manual pass (descriptions are the only hint to original identity).
  - Verified: `tsc --noEmit` error count unchanged vs. baseline (11, all pre-existing in `lib/networth/test.ts`), `npm run build` exit 0 with no warnings, and a runtime check confirmed all 14 picker categories map to needs/wants with none hitting the `other` fallback.

- ✅ Category cleanup + adaptive picker (2026-06-19): removed `personal-care`/`gifts`/`pets`/`home-maintenance` from `lib/utils.ts`; reassigned 63 expenses + 2 recurring blueprints to `other` via `scripts/reassign-removed-categories.ts`. Expense-form category dropdown now sorts by household usage (most-used on top, `other` pinned last) via new `GET /api/categories/usage`; counts come live from the DB so it keeps adapting.
  - ⚠️ The reassignment was **not reversible**: `updateMany` overwrote each row's original category with `other`, and `prisma/dev.db` has no git history/backup — so the original personal-care/gifts/home-maintenance split (31/16/16) is unrecoverable. Per-row identity is lost (descriptions survive as the only hint).
  - ↳ Net-worth 50/30/20 mapping (`lib/networth/category-mapping.ts`) updated to reflect this: dropped the four deleted categories and moved `other` into **wants**, so those reassigned rows now count as Wants (Discretionary) instead of an uncounted "other" bucket. Drives both the API math (`summary/route.ts`) and the chips (`monthly-progress-tracker.tsx`).
- ✅ Dark-mode color fixes (2026-06-19): Settlements (pending row + Settlement History card/table) and Settings (member rows, keyboard-shortcut rows, notification-preview pill buttons) were painting `bg-white/*` with no dark variant → light-gray boxes; added matching `dark:bg-stone-950/50` fills + `dark:` text variants.

- ✅ V2 Dashboard (sidebar, neutral-stone cards, URL month state, keyboard shortcuts, mobile bottom-sheet picker) — see `/docs/CHANGELOG_V2_DASHBOARD.md`.
- ✅ Net Worth dashboard (50/30/20 budget, PIN auth, httpOnly cookie sessions, full month isolation, one-time income frequency) — see `/docs/CHANGELOG_NET_WORTH.md`.
- ✅ Notification System infrastructure (Resend client, email templates, budget-alert trigger on expense create) — currently behind a "Coming Soon" preview pending Resend domain verification.
- ✅ Performance pass (cron N+1 fix, composite index, debounced listeners, parallel budget-alert queries, paginated expenses API).
- ✅ Fixed dashboard empty-state "Add expense" button (2026-06-01): both `ExpenseForm` instances in `dashboard-page-content.tsx` had `onSubmit` stubs that closed the dialog + refetched but never POSTed to `/api/expenses`, so adds silently did nothing on an empty month. Added a `handleAddExpense` handler that POSTs (and throws on failure so the form shows the error), wired to both instances.
- ✅ Recurring expense feature deactivated (2026-05-30): all 9 blueprints set `isActive=false` after recurring round-3 bugs (May rent over-count, missing June/July). Code/cron/UI remain; all entry is manual going forward. See `scripts/deactivate-all-recurring.ts`.

---

## Shipped this branch

- ✅ Calm Ledger visual overhaul (2026-12-20): retired Golden Crust chrome for a neutral personal-finance dashboard. Tokens, shell, dashboard KPI/monthly-close checklist, expenses ledger, import dropzone, and remaining pages now share one system. `/test` and recurring-expense creation chrome removed. APIs, Clerk auth, import pipeline, and Prisma schema unchanged.
  - Review: `npx tsc --noEmit`, `npm test`, and `npm run build` passed. Browser checks covered dashboard add-expense, expenses ledger, import empty/error/parse states, remaining pages, dark mode, and mobile nav.
- ✅ Warm Crust & Linen palette (2026-12-20): kept the Calm Ledger layout, then retuned surfaces to linen/oat and rye/espresso, primary accent to toasted crust, and positive money states to sage. Charts, badges, and `docs/DESIGN_SYSTEM.md` follow the same tokens.

## In Progress

### Neon cold-start first load (this branch)

- [x] Confirm production `PrismaClientInitializationError` on `GET /dashboard` is the first `prisma.household.findUnique()` after idle
- [x] Raise Prisma connect/pool timeouts in the shared client and retry transient Neon wake failures
- [x] Show an in-app retry state if a request still fails after those retries
- [x] Keep `npx tsc --noEmit`, `npm test`, and `npm run build` passing

Review: Neon scale-to-zero was causing the first authenticated page load after idle to fail in `app/(new-layout)/layout.tsx` via `getHouseholdId()`. The shared Prisma client now applies `connect_timeout=15` and `pool_timeout=15` when missing, retries transient connection errors with backoff, and `app/error.tsx` shows a retry state if those attempts still fail. Schema, migrations, APIs, and Clerk auth were left unchanged.

### Statement import pipeline (this branch)

- [x] Phase 0: `prisma migrate deploy`, baseline migrations, net-worth household scoping, expense Zod validation, calendar-date month filters
- [x] Additive import schema, CSV/PDF/image ingest, dedup, categorization, review UI, assistant Bearer API
- [x] Fix Wealthsimple CSV sign convention so purchases import as expenses, payments skip as payments, and issuer categories map onto Bready categories
- [x] Add discard for staged imports, remove for staged rows, and a confirm step on committed-import undo
- [ ] Production: Neon backup, then `npx prisma migrate resolve --applied 20251219120000_baseline_current_schema` before the first production `migrate deploy`. Preview builds skip migrate because they share the production DATABASE_URL.

Review: CSV import now uses `transaction_type` when present and otherwise detects whether spending is stored as negative amounts. Purchases stay included; card payments skip as payments; refunds stay flagged. Issuer category labels map onto Bready categories before keyword fallback. `/import` can discard a staged import (including ones staged before this parser fix), remove individual staged rows, and undo a committed import after a confirm that says the created expenses will be deleted. Schema, existing API response shapes, and Clerk auth were left unchanged.

## Earlier in progress

### Phase 3: Polish & Accessibility ✨

**Mobile**
- [ ] Swipe navigation between pages (Dashboard ↔ Expenses ↔ Budgets ↔ Insights) with dot indicator.
- [ ] Smart FAB — hide on scroll-down, show on scroll-up, thumb-zone positioning.

**Onboarding**
- [ ] First-time tour modal (4 steps: sidebar, add expense, budgets, settings) with skip option.
- [ ] Contextual tooltips for budget health, shared vs personal expenses, "?" icons for complex features.

**Accessibility**
- [ ] Semantic HTML audit — swap `<div>`-heavy structure for `<article>`/`<section>`/`<header>`, fix heading hierarchy, use `<data>` for numbers.
- [ ] `aria-live` regions for dynamic updates (added/deleted expenses, budget warnings).
- [ ] Screen reader: announce expense add/delete, budget warnings, descriptive chart alt text.

**Performance**
- [ ] Lazy load Insights page (charts are heavy) and modal/dialog components.
- [ ] Memoize expensive calculations (stats, charts); `React.memo` for frequently re-rendered components.
- [ ] Bundle audit with `@next/bundle-analyzer`, prune unused deps, dynamic-import heavy libs.

### Security Hardening (target: 7.2/10 → ~4.0/10 risk)

- [ ] **Phase 1.2 — CSRF protection** on all POST/PUT/DELETE routes. Token generation + validation system, form integration, cross-origin test.
- [ ] **Phase 2.1 — Security headers** in `next.config.ts`: CSP (nonce), HSTS, X-Frame-Options: DENY, X-Content-Type-Options: nosniff, Referrer-Policy, Permissions-Policy.
- [ ] **Phase 2.2 — PIN strength**: 8+ chars, letters + numbers + special, block common patterns (1234, 0000), strength meter in UI.
- [ ] **Phase 2.3 — Rate limiting**: Upstash Redis middleware on all API routes (stricter on auth), `X-RateLimit-*` response headers, per-endpoint limits.

Reference docs: `/SECURITY_AUDIT_REPORT_2025.md`, `/SECURITY_MIGRATION_NOTES.md`.

### Notification System — remaining ~1 hour

**Phase 5 — Daily reminders cron**
- [ ] `lib/notifications/settlement-reminders.ts` — query settlements with `lastSettlementDate` older than user-pref threshold; filter by `settlementRemindersEnabled`; batch send.
- [ ] `lib/notifications/recurring-reminders.ts` — query `RecurringExpense` where `nextDate` within user-pref window; filter by `recurringRemindersEnabled`; batch send.
- [ ] `/app/api/cron/daily-notifications/route.ts` — calls both reminder fns, `CRON_SECRET` header auth, returns summary count.
- [ ] `vercel.json` — add `"0 9 * * *"` schedule (9 AM UTC daily) → `/api/cron/daily-notifications`.

**Phase 6 — Testing & rollout**
- [ ] Manual end-to-end: cross 75% threshold, trigger settlement reminder via date adjustment, set recurring expense due soon, toggle preferences off.
- [ ] Edge cases: no email, `emailEnabled: false`, Resend API error (log + don't crash), multiple thresholds crossed (only highest sent).
- [ ] Production: add `RESEND_API_KEY` to Vercel env, test cron via `vercel dev --yes`, verify no dupes, check rendering in Gmail/Outlook/Apple Mail.
- [ ] Lift "Coming Soon" wrapper once Resend domain is verified.

---

## Nice-to-have backlog

- [ ] PDF export of monthly reports.
- [ ] Spending goals + achievements.
- [ ] Custom user-defined expense categories.
- [ ] Multi-currency support.
- [ ] Receipt image lightbox/viewer.
- [ ] Expense search/filter on dashboard.

---

## Working agreements

1. Plan first → confirm with user → implement → high-level recap.
2. Every change as small as possible. Touch only the code the task requires.
3. Trace the **whole** code flow when debugging — no assumptions, no temp fixes, find root causes.
4. Run a local build before pushing to production.
5. Keep this file slim; archive completed work to `/docs/archived/`.

---

## Reference links

- [Vercel preview](https://bready-git-feature-navigation-redesign-michael-lys-projects.vercel.app)
- [GitHub PR #1](https://github.com/milleely/bready/pull/1)
