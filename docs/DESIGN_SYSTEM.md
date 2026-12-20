# Bready Design System

**Version:** 2.1  
**Last Updated:** December 2026  
**Theme:** Warm Crust & Linen

---

## Design philosophy

Bready is a household finance tracker. The interface keeps a clean personal-finance layout, sharp `tabular-nums` figures, and a subtle bread identity: warm linen surfaces, a toasted-crust accent, and sage for healthy money states.

### Core principles

1. **Scannability** — KPIs, ledgers, and statuses should be readable at a glance.
2. **Warm quiet surfaces** — Linen/oat in light mode, rye/espresso in dark mode. No heavy yellow or orange blocks.
3. **Tabular money** — Every currency figure uses `tabular-nums`.
4. **One brand accent** — Toasted amber / crust is reserved for primary actions, active navigation, focus rings, and brand highlights.
5. **Status is semantic** — Sage means under budget, gains, or a completed close step. Terracotta means over budget or destructive. Warning stays a distinct amber.

---

## Color palette

Tokens live in `app/globals.css`.

### Light — linen / oat

| Token | Role |
| --- | --- |
| `--color-background` | Warm oat page canvas |
| `--color-card` | Linen cards, sidebar, dialogs |
| `--color-foreground` | Espresso text |
| `--color-muted-foreground` | Secondary text |
| `--color-primary` | Toasted amber / crust CTAs and active nav |
| `--color-border` | Warm hairline borders |
| `--color-sage` | Positive financial states |
| `--color-terracotta` | Over-budget and destructive alerts |

### Dark — rye / espresso

Dark mode uses the same token names with warm rye surfaces and a brighter crust primary. Components should use `bg-card`, `bg-background`, `text-foreground`, and `border-border` rather than hardcoded `bg-white`.

### Status

- On track / success / gains: sage (`text-sage`, `bg-sage-muted`)
- Warning: amber
- Over budget / destructive: terracotta (`text-terracotta`, `bg-terracotta-muted`)
- Neutral notice: muted

---

## Typography

- UI font: Inter (`--font-sans`)
- Page titles: semibold, tight tracking
- Currency and counts: `tabular-nums`
- Labels: 11px uppercase tracking for KPI captions

---

## Layout

### App shell

- Desktop: 240px sidebar (64px collapsed) with primary **Add expense** and secondary **Import statement**
- Desktop top bar: month selector on the left, Import + Add expense on the right
- Mobile: sticky header with month bar, thumb-friendly bottom nav (`Home`, `Expenses`, `Import`, `Budgets`, `More`)

### Page structure

1. Page header with title, short description, and actions
2. KPI or summary strip where the page is quantitative
3. Primary working surface (ledger, checklist, charts, forms)
4. Empty and error states with a clear next action

### Spacing and radius

- Page padding: 16px mobile, 24–32px desktop
- Cards: `rounded-xl`, 1px warm border, light warm shadow
- Controls: 36px default height; 44px+ tap targets on mobile import and month controls

---

## Components

### Buttons

Use the shared `Button` variants. Do not add gradient fills.

- Primary: crust `Add expense`, `Save`, `Parse statement`
- Outline: `Import statement`, secondary actions
- Ghost: table actions, month navigation

### KPI cards

Use `StatCard` for dashboard totals. Values are tabular and compact.

### Tables

Expense ledgers should be dense, with right-aligned amounts, import/uncategorized badges, and a sticky month-total bar.

### Charts

Recharts series use `--chart-1` through `--chart-5`: crust, sage, rye, terracotta, and oat gold. Keep fills quiet and tooltips on card surfaces.

### Empty and error states

Use `EmptyState` with a next action. Import parse failures and empty files should explain what to try next.

---

## Monthly close

The dashboard checklist is grounded in live month data:

1. Import statements or screenshots
2. Review uncategorized or duplicate rows
3. Check budgets and settlements

Completed steps use sage.

---

## Accessibility

- Visible focus rings using `--color-ring` (crust)
- Keyboard shortcuts remain available from Settings
- Status is never communicated by color alone
- Mobile nav targets are at least 52px tall

---

## Do / don't

**Do**

- Use design tokens and shared primitives
- Keep crust for brand/actions and sage for positive money states
- Preserve existing APIs, auth, and import behavior

**Don't**

- Reintroduce Golden Crust gradients, toast textures, or saturated yellow blocks
- Hardcode light-only `bg-white` fills
- Surface deactivated recurring-expense creation UI
