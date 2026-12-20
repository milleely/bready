# Bready Design System

**Version:** 2.0  
**Last Updated:** December 2026  
**Theme:** Calm Ledger

---

## Design philosophy

Bready is a household finance tracker. The interface should feel like a modern personal-finance dashboard: quiet surfaces, sharp numbers, and a single restrained accent.

### Core principles

1. **Scannability** — KPIs, ledgers, and statuses should be readable at a glance.
2. **Calm surfaces** — Neutral light and dark canvases; no decorative gradients.
3. **Tabular money** — Every currency figure uses `tabular-nums`.
4. **One accent** — Teal is reserved for primary actions, active navigation, and links.
5. **Status is semantic** — Amber means warning, rose means over budget, green means settled or on track.

---

## Color palette

Tokens live in `app/globals.css`.

### Light

| Token | Role |
| --- | --- |
| `--color-background` | Page canvas |
| `--color-card` | Cards, sidebar, dialogs |
| `--color-foreground` | Primary text |
| `--color-muted-foreground` | Secondary text |
| `--color-primary` | Teal accent and primary buttons |
| `--color-border` | Hairline borders |

### Dark

Dark mode uses the same token names with cooler charcoal surfaces and a brighter teal primary. Components should use `bg-card`, `bg-background`, `text-foreground`, and `border-border` rather than hardcoded `bg-white`.

### Status

- On track / success: emerald
- Warning: amber
- Over budget / destructive: rose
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
- Cards: `rounded-xl`, 1px border, light shadow
- Controls: 36px default height; 44px+ tap targets on mobile import and month controls

---

## Components

### Buttons

Use the shared `Button` variants. Do not add gradient fills.

- Primary: `Add expense`, `Save`, `Parse statement`
- Outline: `Import statement`, secondary actions
- Ghost: table actions, month navigation

### KPI cards

Use `StatCard` for dashboard totals. Values are tabular and compact.

### Tables

Expense ledgers should be dense, with right-aligned amounts, import/uncategorized badges, and a sticky month-total bar.

### Charts

Recharts series use `--chart-1` through `--chart-5`. Keep fills quiet and tooltips on card surfaces.

### Empty and error states

Use `EmptyState` with a next action. Import parse failures and empty files should explain what to try next.

---

## Monthly close

The dashboard checklist is grounded in live month data:

1. Import statements or screenshots
2. Review uncategorized or duplicate rows
3. Check budgets and settlements

---

## Accessibility

- Visible focus rings using `--color-ring`
- Keyboard shortcuts remain available from Settings
- Status is never communicated by color alone
- Mobile nav targets are at least 52px tall

---

## Do / don't

**Do**

- Use design tokens and shared primitives
- Keep amber for warnings only
- Preserve existing APIs, auth, and import behavior

**Don't**

- Reintroduce Golden Crust gradients or toast textures
- Hardcode light-only `bg-white` fills
- Surface deactivated recurring-expense creation UI
