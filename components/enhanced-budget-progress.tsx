"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatCurrency, categories } from "@/lib/utils"
import { Target, AlertTriangle, CheckCircle2, AlertCircle, Trash2, Pencil } from "lucide-react"

interface Budget {
  id: string
  category: string
  amount: number
  month: string
  userId: string | null
}

interface CategorySpending {
  category: string
  amount: number
}

interface Expense {
  id: string
  amount: number
  category: string
  userId: string
  isShared: boolean
}

interface User {
  id: string
  name: string
  email: string | null
  color: string
}

interface BudgetProgressProps {
  budgets: Budget[]
  expenses: Expense[]
  spendingByCategory: CategorySpending[]
  users: User[]
  onEdit: (budget: Budget) => void
  onDelete: (id: string) => Promise<void>
}

export function EnhancedBudgetProgress({ budgets, expenses, spendingByCategory, users, onEdit, onDelete }: BudgetProgressProps) {
  if (budgets.length === 0) {
    return null
  }

  const getBudgetStatus = (percentage: number, isOverBudget: boolean, categoryColor: string) => {
    if (isOverBudget) {
      return {
        color: "destructive" as const,
        icon: AlertTriangle,
        label: "Over Budget",
        progressColor: "bg-terracotta-muted0",
        bgColor: categoryColor
      }
    }
    if (percentage > 80) {
      return {
        color: "outline" as const,
        icon: AlertCircle,
        label: "Warning",
        progressColor: "bg-amber-500",
        bgColor: categoryColor
      }
    }
    return {
      color: "secondary" as const,
      icon: CheckCircle2,
      label: "On Track",
        progressColor: "bg-green-500",
      bgColor: categoryColor
    }
  }

  return (
    <Card className="border border-border bg-card shadow-sm dark:border-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-foreground">
          <Target className="h-5 w-5" />
          Budget Tracker
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {budgets.map((budget) => {
            const categoryInfo = categories.find(c => c.value === budget.category)
            const budgetUser = budget.userId ? users.find(u => u.id === budget.userId) : null

            // Calculate spent amount based on budget type
            let spent = 0
            if (budget.userId) {
              // Personal budget: filter expenses by userId AND category
              spent = expenses
                .filter(e => e.userId === budget.userId && e.category === budget.category)
                .reduce((sum, e) => sum + e.amount, 0)
            } else {
              // Shared budget: use total spending for this category
              spent = spendingByCategory.find(s => s.category === budget.category)?.amount || 0
            }

            const percentage = Math.min((spent / budget.amount) * 100, 100)
            const isOverBudget = spent > budget.amount
            const remaining = budget.amount - spent
            const categoryColor = categoryInfo?.color || '#78716c'
            const status = getBudgetStatus(percentage, isOverBudget, categoryColor)
            const StatusIcon = status.icon

            return (
              <div key={budget.id} className="rounded-xl p-4 shadow-sm border border-border bg-muted dark:border-border dark:bg-muted">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="h-10 w-10 rounded-lg flex items-center justify-center shadow-sm"
                      style={{ backgroundColor: categoryInfo?.color || '#78716c' }}
                    >
                      <span className="text-white text-xl">
                        {categoryInfo?.icon || "🍞"}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground text-base">
                        {categoryInfo?.label || budget.category}
                      </h3>
                      {/* User/Shared indicator badge */}
                      <div className="mt-1 mb-1">
                        {budgetUser ? (
                          <Badge variant="outline" className="text-xs px-2 py-0.5 border-border bg-card text-foreground dark:border-border dark:bg-card dark:text-foreground inline-flex items-center">
                            <div
                              className="h-2 w-2 rounded-full mr-1.5"
                              style={{ backgroundColor: budgetUser.color }}
                            />
                            {budgetUser.name}
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="text-xs px-2 py-0.5 bg-muted text-muted-foreground dark:bg-muted dark:text-foreground inline-flex items-center">
                            Shared
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mt-0.5">
                        {formatCurrency(spent)} / {formatCurrency(budget.amount)}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onEdit(budget)}
                      className="h-11 w-11 hover:bg-muted text-primary"
                      aria-label={`Edit ${categoryInfo?.label || budget.category} budget`}
                    >
                      <Pencil className="h-5 w-5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onDelete(budget.id)}
                      className="h-11 w-11 hover:bg-terracotta-muted dark:hover:bg-terracotta-muted text-terracotta hover:text-terracotta"
                      aria-label={`Delete ${categoryInfo?.label || budget.category} budget`}
                    >
                      <Trash2 className="h-5 w-5" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="relative">
                    <div className="h-6 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full transition-all duration-500 ease-out rounded-full"
                        style={{
                          width: `${Math.min(percentage, 100)}%`,
                          backgroundColor: isOverBudget ? '#ef4444' : categoryColor
                        }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">
                      {percentage.toFixed(0)}% used
                    </span>
                    {isOverBudget ? (
                      <span className="text-xs font-semibold text-terracotta flex items-center gap-1">
                        {formatCurrency(Math.abs(remaining))} over budget
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-green-600 dark:text-green-400">
                        {formatCurrency(remaining)} remaining
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
