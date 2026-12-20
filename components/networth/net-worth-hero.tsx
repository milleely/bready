"use client"

/**
 * Net Worth Hero Card Component
 *
 * Displays the user's financial summary at a glance:
 * - Total Net Worth
 * - Total Assets
 * - Total Liabilities
 * - Monthly Savings Rate
 */

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { TrendingUp, TrendingDown, DollarSign, PiggyBank, Pencil } from "lucide-react"
import type { NetWorthSummary } from "@/lib/types/networth"

interface NetWorthHeroProps {
  summary: NetWorthSummary
  previousSummary?: NetWorthSummary | null
  onEditExpenses?: () => void
}

export function NetWorthHero({ summary, previousSummary, onEditExpenses }: NetWorthHeroProps) {
  const isPositiveSavings = summary.monthlySavingsRate >= 0
  const savingsRateColor = isPositiveSavings ? "text-sage" : "text-terracotta"

  // Trend calculations for Net Worth
  const hasPreviousData = previousSummary !== null && previousSummary !== undefined
  const netWorthChange = hasPreviousData ? summary.netWorth - previousSummary.netWorth : 0
  const netWorthChangePercent = hasPreviousData && previousSummary.netWorth !== 0
    ? ((netWorthChange / Math.abs(previousSummary.netWorth)) * 100).toFixed(1)
    : "0"
  const isNetWorthUp = netWorthChange >= 0

  return (
    <Card className="border border-border bg-card shadow-sm dark:border-border">
      <CardContent className="pt-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-lg bg-muted">
            <DollarSign className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-foreground">
              {summary.netWorth >= 0 ? "$" : "-$"}
              {Math.abs(summary.netWorth).toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </h2>
            {/* Total Net Worth label + trend indicator on same line */}
            <div className="flex items-center gap-3">
              <p className="text-sm text-muted-foreground">Total Net Worth</p>
              <div className="flex items-center gap-2">
                {hasPreviousData ? (
                  <>
                    {isNetWorthUp ? (
                      <TrendingUp className="h-4 w-4 text-sage" />
                    ) : (
                      <TrendingDown className="h-4 w-4 text-terracotta" />
                    )}
                    <span className={`text-sm font-medium ${isNetWorthUp ? "text-sage" : "text-terracotta"}`}>
                      {isNetWorthUp ? "+" : "-"}$
                      {Math.abs(netWorthChange).toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      ({isNetWorthUp ? "+" : ""}{netWorthChangePercent}% vs last month)
                    </span>
                  </>
                ) : (
                  <span className="text-xs text-muted-foreground">No data from last month</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Financial Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Total Assets */}
          <div className="p-4 rounded-lg border border-border bg-sage-muted">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="h-4 w-4 text-sage" />
              <span className="text-sm font-medium text-foreground">Assets</span>
            </div>
            <p className="text-2xl font-bold text-sage">
              ${summary.totalAssets.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </p>
          </div>

          {/* Total Liabilities */}
          <div className="p-4 rounded-lg border border-border bg-terracotta-muted">
            <div className="flex items-center gap-2 mb-2">
              <TrendingDown className="h-4 w-4 text-terracotta" />
              <span className="text-sm font-medium text-foreground">Liabilities</span>
            </div>
            <p className="text-2xl font-bold text-terracotta">
              ${summary.totalLiabilities.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </p>
          </div>

          {/* Monthly Savings Rate */}
          <div className="p-4 rounded-lg border border-border bg-muted">
            <div className="flex items-center gap-2 mb-2">
              <PiggyBank className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium text-foreground">Savings Rate</span>
            </div>
            <p className={`text-2xl font-bold ${savingsRateColor}`}>
              {summary.monthlySavingsRate.toFixed(1)}%
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {isPositiveSavings ? "Saving" : "Spending"} $
              {Math.abs(summary.monthlyIncome - summary.monthlyExpenses).toLocaleString("en-US", {
                minimumFractionDigits: 2,
              })}{" "}
              per month
            </p>
          </div>
        </div>

        {/* Income vs Expenses */}
        <div className="mt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Monthly Income */}
            <div className="p-4 rounded-lg border border-border bg-sage-muted">
              <p className="text-sm font-medium text-foreground mb-2">Monthly Income</p>
              <p className="text-2xl font-bold text-sage">
                ${summary.monthlyIncome.toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </p>
            </div>
            {/* Monthly Expenses */}
            <div className="p-4 rounded-lg border border-border bg-terracotta-muted">
              <div className="flex items-center gap-2 mb-2">
                <p className="text-sm font-medium text-foreground">Monthly Expenses</p>
                {onEditExpenses && (
                  <Button
                    onClick={onEditExpenses}
                    size="sm"
                    variant="ghost"
                    className="h-6 px-2 text-xs hover:bg-muted"
                  >
                    <Pencil className="h-3 w-3 mr-1" />
                    Edit
                  </Button>
                )}
              </div>
              <p className="text-2xl font-bold text-terracotta">
                ${summary.monthlyExpenses.toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
