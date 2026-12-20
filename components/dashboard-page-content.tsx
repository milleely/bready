"use client"

import { Suspense, useEffect, useState, useMemo, lazy, useRef, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { PageHeader } from "@/components/ui/page-header"
import { EmptyState } from "@/components/ui/empty-state"
import { ChartCard } from "@/components/ui/chart-card"
import { StatCard } from "@/components/ui/stat-card"
import {
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  CircleDashed,
  Plus,
  Upload,
  ListChecks,
  Scale,
  type LucideIcon,
} from "lucide-react"
import { formatCurrency, categories, cn } from "@/lib/utils"
import { monthDateBounds } from "@/lib/dates"
import Link from "next/link"
const SpendingSparkline = lazy(() => import("@/components/spending-sparkline"))
import { ExpenseForm } from "@/components/expense-form"
import { Skeleton } from "@/components/ui/skeleton"

interface Stats {
  totalSpent: number
  sharedExpenses: number
  spendingPerPerson: Array<{
    userId: string
    name: string
    color: string
    total: number
    shared: number
    personal: number
    subscriptionCount: number
  }>
  spendingByCategory: Array<{ category: string; amount: number }>
}

interface Budget {
  id: string
  category: string
  amount: number
  userId: string | null
}

interface Expense {
  id: string
  amount: number
  category: string
  description?: string
  userId: string
  isShared: boolean
  date: string
  importId?: string | null
  user?: { name: string; color: string }
}

interface Settlement {
  from: { id: string; name: string; color: string }
  to: { id: string; name: string; color: string }
  amount: number
}

interface StatementImport {
  id: string
  status: string
  createdAt: string
  fileName: string | null
}

interface User {
  id: string
  name: string
  color: string
}

interface DashboardPageContentProps {
  month?: string
}

export function DashboardPageContent({ month }: DashboardPageContentProps) {
  const [stats, setStats] = useState<Stats>({
    totalSpent: 0,
    sharedExpenses: 0,
    spendingPerPerson: [],
    spendingByCategory: [],
  })
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [settlements, setSettlements] = useState<Settlement[]>([])
  const [imports, setImports] = useState<StatementImport[]>([])
  const [previousMonthTotal, setPreviousMonthTotal] = useState<number>(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [expenseFormOpen, setExpenseFormOpen] = useState(false)
  const [users, setUsers] = useState<User[]>([])

  const getCurrentMonth = () => {
    const today = new Date()
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`
  }

  const selectedMonth = month || getCurrentMonth()

  const getMonthName = (monthStr: string) => {
    const [year, monthNum] = monthStr.split('-').map(Number)
    const date = new Date(year, monthNum - 1)
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  }

  const getPreviousMonthOf = (monthStr: string) => {
    const [year, monthNum] = monthStr.split('-').map(Number)
    const prevMonth = new Date(year, monthNum - 2, 1)
    return `${prevMonth.getFullYear()}-${String(prevMonth.getMonth() + 1).padStart(2, '0')}`
  }

  const fetchData = async () => {
    try {
      setError(null)
      const prevMonth = getPreviousMonthOf(selectedMonth)
      const { startDate, endDate } = monthDateBounds(selectedMonth)
      const { startDate: prevStartDate, endDate: prevEndDate } = monthDateBounds(prevMonth)

      const [statsRes, budgetsRes, expensesRes, settlementsRes, prevStatsRes, importsRes] = await Promise.all([
        fetch(`/api/stats?startDate=${startDate}&endDate=${endDate}`),
        fetch(`/api/budgets?month=${selectedMonth}`),
        fetch(`/api/expenses?startDate=${startDate}&endDate=${endDate}`),
        fetch(`/api/settlements?startDate=${startDate}&endDate=${endDate}`),
        fetch(`/api/stats?startDate=${prevStartDate}&endDate=${prevEndDate}`),
        fetch(`/api/imports`),
      ])

      if (!statsRes.ok || !expensesRes.ok) {
        throw new Error("Could not load this month's dashboard")
      }

      const [statsData, budgetsData, expensesData, settlementsData, prevStatsData, importsData] = await Promise.all([
        statsRes.json(),
        budgetsRes.json(),
        expensesRes.json(),
        settlementsRes.json(),
        prevStatsRes.json(),
        importsRes.ok ? importsRes.json() : Promise.resolve([]),
      ])

      setStats(statsData)
      setBudgets(Array.isArray(budgetsData) ? budgetsData : [])
      setExpenses(Array.isArray(expensesData) ? expensesData : [])
      setSettlements(Array.isArray(settlementsData) ? settlementsData : [])
      setImports(Array.isArray(importsData) ? importsData : [])
      setPreviousMonthTotal(prevStatsData.totalSpent || 0)
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err)
      setError(err instanceof Error ? err.message : "Could not load dashboard")
    } finally {
      setLoading(false)
    }
  }

  const handleAddExpense = async (expense: {
    amount: number
    category: string
    description: string
    date: Date | string
    isShared: boolean
    userId: string
  }) => {
    const res = await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(expense),
    })
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}))
      throw new Error(errorData.error || `Server error (${res.status})`)
    }
    setExpenseFormOpen(false)
    await fetchData()
  }

  useEffect(() => {
    setLoading(true)
    fetchData()
  }, [selectedMonth])

  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const debouncedFetchData = useCallback(() => {
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current)
    }
    debounceTimeoutRef.current = setTimeout(() => {
      fetchData()
    }, 150)
  }, [selectedMonth])

  useEffect(() => {
    const handleExpenseChange = () => {
      debouncedFetchData()
    }

    window.addEventListener('expenseAdded', handleExpenseChange)
    window.addEventListener('expenseEdited', handleExpenseChange)
    window.addEventListener('expenseDeleted', handleExpenseChange)

    return () => {
      window.removeEventListener('expenseAdded', handleExpenseChange)
      window.removeEventListener('expenseEdited', handleExpenseChange)
      window.removeEventListener('expenseDeleted', handleExpenseChange)
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current)
      }
    }
  }, [debouncedFetchData])

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await fetch('/api/users')
        if (response.ok) {
          const usersData = await response.json()
          setUsers(usersData)
        }
      } catch (error) {
        console.error('Failed to fetch users:', error)
      }
    }
    fetchUsers()
  }, [])

  const budgetHealth = useMemo(() => {
    if (!stats.spendingByCategory) return { onTrack: 0, warning: 0, over: 0 }
    if (budgets.length === 0) return { onTrack: 0, warning: 0, over: 0 }

    let onTrack = 0
    let warning = 0
    let over = 0

    budgets.forEach(budget => {
      const spent = budget.userId
        ? expenses.filter(e => e.userId === budget.userId && e.category === budget.category)
            .reduce((sum, e) => sum + e.amount, 0)
        : stats.spendingByCategory.find(s => s.category === budget.category)?.amount || 0

      const percentage = (spent / budget.amount) * 100

      if (percentage > 100) over++
      else if (percentage > 80) warning++
      else onTrack++
    })

    return { onTrack, warning, over }
  }, [budgets, expenses, stats.spendingByCategory])

  const topCategories = useMemo(() =>
    [...(stats.spendingByCategory || [])]
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5),
    [stats.spendingByCategory]
  )

  const totalBudget = budgets.reduce((sum, budget) => sum + budget.amount, 0)
  const budgetRemaining = totalBudget - stats.totalSpent
  const personalExpenses = stats.totalSpent - stats.sharedExpenses
  const uncategorizedCount = expenses.filter((expense) => expense.category === "other").length
  const importedCount = expenses.filter((expense) => Boolean(expense.importId)).length
  const monthImports = imports.filter((item) => item.createdAt?.startsWith(selectedMonth) || item.status === "review")
  const pendingReviewImports = imports.filter((item) => item.status === "review")
  const settlementTotal = settlements.reduce((sum, item) => sum + item.amount, 0)

  const spendingChange = stats.totalSpent - previousMonthTotal
  const spendingChangePercent = previousMonthTotal > 0
    ? ((spendingChange / previousMonthTotal) * 100).toFixed(1)
    : 0
  const isSpendingUp = spendingChange > 0
  const hasPreviousMonthData = previousMonthTotal > 0

  const daysInMonth = (() => {
    const [year, monthNum] = selectedMonth.split("-").map(Number)
    return new Date(year, monthNum, 0).getDate()
  })()
  const avgPerDay = stats.totalSpent > 0 ? stats.totalSpent / daysInMonth : 0

  const checklist = [
    {
      id: "import",
      title: "Import statements or screenshots",
      detail: pendingReviewImports.length > 0
        ? `${pendingReviewImports.length} import${pendingReviewImports.length === 1 ? "" : "s"} waiting for review`
        : importedCount > 0
          ? `${importedCount} imported expense${importedCount === 1 ? "" : "s"} this month`
          : monthImports.length > 0
            ? `${monthImports.length} import${monthImports.length === 1 ? "" : "s"} started`
            : "No statements imported for this month yet",
      done: importedCount > 0 && pendingReviewImports.length === 0,
      href: `/import?month=${selectedMonth}`,
      action: pendingReviewImports.length > 0 ? "Review import" : "Import",
      Icon: Upload,
    },
    {
      id: "review",
      title: "Review uncategorized or duplicate rows",
      detail: pendingReviewImports.length > 0
        ? "Open the import review to confirm duplicates and categories"
        : uncategorizedCount > 0
          ? `${uncategorizedCount} expense${uncategorizedCount === 1 ? "" : "s"} still marked Other`
          : expenses.length > 0
            ? "No uncategorized expenses this month"
            : "Add or import expenses to review",
      done: expenses.length > 0 && uncategorizedCount === 0 && pendingReviewImports.length === 0,
      href: pendingReviewImports.length > 0 ? `/import?id=${pendingReviewImports[0].id}` : `/expenses?month=${selectedMonth}`,
      action: "Review",
      Icon: ListChecks,
    },
    {
      id: "close",
      title: "Check budgets and settlements",
      detail: budgets.length === 0
        ? "No budgets set for this month"
        : settlements.length > 0
          ? `${settlements.length} settlement${settlements.length === 1 ? "" : "s"} still open · ${formatCurrency(settlementTotal)}`
          : budgetHealth.over > 0
            ? `${budgetHealth.over} budget${budgetHealth.over === 1 ? "" : "s"} over limit`
            : "Budgets are set and shared balances are clear",
      done: budgets.length > 0 && settlements.length === 0 && budgetHealth.over === 0,
      href: settlements.length > 0 ? `/settlements?month=${selectedMonth}` : `/budgets?month=${selectedMonth}`,
      action: settlements.length > 0 ? "Settle" : "Budgets",
      Icon: Scale,
    },
  ]

  const completedSteps = checklist.filter((step) => step.done).length

  if (loading) {
    return (
      <div className="space-y-6" role="status" aria-busy="true">
        <span className="sr-only">Loading dashboard</span>
        <div className="space-y-2">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-48 rounded-xl" />
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader title="Dashboard" description={`Your snapshot for ${getMonthName(selectedMonth)}.`} />
        <EmptyState
          icon={AlertTriangle}
          title="Dashboard unavailable"
          description={error}
          action={<Button onClick={() => { setLoading(true); fetchData() }}>Try again</Button>}
          className="rounded-xl border border-border bg-card"
        />
      </div>
    )
  }

  const recentExpenses = expenses.slice(0, 6)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description={`${getMonthName(selectedMonth)} overview for the household.`}
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Monthly totals">
        <StatCard
          label="Total spent"
          value={formatCurrency(stats.totalSpent)}
          hint={hasPreviousMonthData ? undefined : "No prior month to compare"}
          trend={hasPreviousMonthData ? {
            direction: spendingChange === 0 ? "flat" : isSpendingUp ? "up" : "down",
            delta: `${isSpendingUp ? "+" : ""}${formatCurrency(Math.abs(spendingChange))}`,
            period: `${spendingChangePercent}% vs last month`,
            invertSemantics: true,
          } : undefined}
        />
        <StatCard
          label="Budget remaining"
          value={totalBudget > 0 ? formatCurrency(budgetRemaining) : "—"}
          hint={totalBudget > 0 ? `${formatCurrency(totalBudget)} budgeted` : "Set budgets to track pacing"}
          tone={totalBudget > 0 && budgetRemaining < 0 ? "warning" : "neutral"}
        />
        <StatCard
          label="Shared"
          value={formatCurrency(stats.sharedExpenses)}
          hint={`${formatCurrency(personalExpenses)} personal`}
        />
        <StatCard
          label="Open settlements"
          value={settlements.length === 0 ? "Clear" : formatCurrency(settlementTotal)}
          hint={settlements.length === 0 ? "No balances to settle" : `${settlements.length} pending`}
          tone={settlements.length > 0 ? "warning" : "success"}
        />
      </section>

      <Card className="border-border">
        <CardHeader className="flex flex-row items-center justify-between gap-3 pb-3">
          <div>
            <CardTitle className="text-sm font-semibold">Monthly close</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              {completedSteps} of {checklist.length} steps complete for {getMonthName(selectedMonth)}.
            </p>
          </div>
          <Badge variant="outline" className="tabular-nums">
            {completedSteps}/{checklist.length}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-2">
          {checklist.map((step) => {
            const Icon = step.Icon
            return (
              <div
                key={step.id}
                className="flex flex-col gap-3 rounded-lg border border-border bg-muted/40 px-3 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <div className={cn(
                    "mt-0.5 flex h-8 w-8 items-center justify-center rounded-full",
                    step.done ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300" : "bg-background text-muted-foreground"
                  )}>
                    {step.done ? <CheckCircle2 className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{step.title}</p>
                    <p className="text-sm text-muted-foreground">{step.detail}</p>
                  </div>
                </div>
                <Button variant={step.done ? "ghost" : "outline"} size="sm" asChild>
                  <Link href={step.href}>
                    {step.done ? "View" : step.action}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            )
          })}
        </CardContent>
      </Card>

      {stats.totalSpent === 0 && expenses.length === 0 ? (
        <EmptyState
          icon={Plus}
          title="No spending this month"
          description="Add an expense or import a statement to start the monthly close."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => setExpenseFormOpen(true)}>
                <Plus className="h-4 w-4" />
                Add expense
              </Button>
              <Button variant="outline" asChild>
                <Link href={`/import?month=${selectedMonth}`}>Import statement</Link>
              </Button>
            </div>
          }
          className="rounded-xl border border-border bg-card"
        />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <ChartCard
              title="Daily spending"
              description="This month"
              footer={`Avg ${formatCurrency(avgPerDay)} per day`}
            >
              <div className="h-44 w-full">
                <Suspense fallback={<Skeleton className="h-44 w-full rounded-lg" />}>
                  <SpendingSparkline expenses={expenses} month={selectedMonth} />
                </Suspense>
              </div>
            </ChartCard>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                <CardTitle className="text-sm font-semibold">Budget health</CardTitle>
                {budgets.length > 0 && (
                  <Badge variant="outline" className="gap-1">
                    {budgetHealth.over > 0 ? (
                      <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
                    ) : budgetHealth.warning > 0 ? (
                      <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    )}
                    {budgetHealth.over > 0 ? "Over budget" : budgetHealth.warning > 0 ? "Watching" : "On track"}
                  </Badge>
                )}
              </CardHeader>
              <CardContent>
                {budgets.length === 0 ? (
                  <div className="flex flex-col items-start gap-3 py-2">
                    <p className="text-sm text-muted-foreground">
                      No budgets yet. Set a category limit to track pacing.
                    </p>
                    <Button size="sm" asChild>
                      <Link href={`/budgets?month=${selectedMonth}`}>Set a budget</Link>
                    </Button>
                  </div>
                ) : (
                  <ul className="space-y-2.5">
                    <BudgetHealthRow Icon={CheckCircle2} label="On track" count={budgetHealth.onTrack} total={budgets.length} tone="success" />
                    <BudgetHealthRow Icon={AlertCircle} label="Watching" count={budgetHealth.warning} total={budgets.length} tone="warning" />
                    <BudgetHealthRow Icon={CircleDashed} label="Over budget" count={budgetHealth.over} total={budgets.length} tone="danger" />
                    <li>
                      <Link href={`/budgets?month=${selectedMonth}`} className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                        View budgets
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </li>
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                <CardTitle className="text-sm font-semibold">Top categories</CardTitle>
                <Link href={`/expenses?month=${selectedMonth}`} className="text-sm font-medium text-primary hover:underline">
                  View all
                </Link>
              </CardHeader>
              <CardContent className="space-y-4">
                {topCategories.map((cat) => {
                  const categoryInfo = categories.find((c) => c.value === cat.category)
                  const percentage = stats.totalSpent > 0 ? ((cat.amount / stats.totalSpent) * 100).toFixed(1) : "0.0"
                  return (
                    <div key={cat.category} className="space-y-2">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className="inline-flex h-6 w-6 items-center justify-center rounded-full text-sm"
                            aria-hidden="true"
                            style={{ backgroundColor: `${categoryInfo?.color || "#78716c"}1a` }}
                          >
                            {categoryInfo?.icon || "📦"}
                          </span>
                          <span className="truncate font-medium text-foreground">
                            {categoryInfo?.label || cat.category}
                          </span>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold tabular-nums text-foreground">{formatCurrency(cat.amount)}</div>
                          <div className="text-xs tabular-nums text-muted-foreground">{percentage}%</div>
                        </div>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${percentage}%`, backgroundColor: categoryInfo?.color || "#78716c" }}
                        />
                      </div>
                    </div>
                  )
                })}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                <CardTitle className="text-sm font-semibold">Recent transactions</CardTitle>
                <Link href={`/expenses?month=${selectedMonth}`} className="text-sm font-medium text-primary hover:underline">
                  Ledger
                </Link>
              </CardHeader>
              <CardContent>
                {recentExpenses.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">No transactions this month.</p>
                ) : (
                  <ul className="divide-y divide-border">
                    {recentExpenses.map((expense) => {
                      const categoryInfo = categories.find((c) => c.value === expense.category)
                      return (
                        <li key={expense.id} className="flex items-center justify-between gap-3 py-2.5">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground">
                              {expense.description || categoryInfo?.label || expense.category}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {categoryInfo?.label || expense.category}
                              {expense.importId ? " · Imported" : ""}
                              {expense.isShared ? " · Shared" : " · Personal"}
                            </p>
                          </div>
                          <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                            {formatCurrency(expense.amount)}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {expenseFormOpen && (
        <ExpenseForm
          users={users}
          onSubmit={handleAddExpense}
          open={expenseFormOpen}
          onOpenChange={setExpenseFormOpen}
        />
      )}
    </div>
  )
}

function BudgetHealthRow({
  Icon,
  label,
  count,
  total,
  tone,
}: {
  Icon: LucideIcon
  label: string
  count: number
  total: number
  tone: "success" | "warning" | "danger"
}) {
  const iconColor = {
    success: "text-emerald-600 dark:text-emerald-400",
    warning: "text-primary",
    danger: "text-rose-600 dark:text-rose-400",
  }[tone]
  return (
    <li className="flex items-center justify-between text-sm">
      <span className="flex items-center gap-2 text-muted-foreground">
        <Icon className={cn("h-4 w-4", iconColor)} aria-hidden="true" />
        {label}
      </span>
      <span className="tabular-nums text-muted-foreground">
        <span className="font-semibold text-foreground">{count}</span>
        <span> of {total}</span>
      </span>
    </li>
  )
}
