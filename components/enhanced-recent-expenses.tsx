"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ExportDialog } from "@/components/export-dialog"
import { ExpenseDataTable } from "@/components/expense-data-table"
import { Filter, ChevronDown, ChevronUp, X } from "lucide-react"
import { categories } from "@/lib/utils"

interface User {
  id: string
  name: string
  email: string | null
  color: string
}

interface Expense {
  id: string
  amount: number
  category: string
  description: string
  date: Date | string
  isShared: boolean
  userId: string
  recurringExpenseId?: string | null
  importId?: string | null
  user: {
    id: string
    name: string
    email: string | null
    color: string
  }
}

interface EnhancedRecentExpensesProps {
  expenses: Expense[]
  users: User[]
  onEdit?: (expense: Expense) => void
  onDelete?: (id: string) => void
  onDeleteRecurring?: (recurringId: string, fromDate: Date | string) => void
  selectedUser: string | null
  setSelectedUser: (id: string | null) => void
  selectedCategory: string | null
  setSelectedCategory: (category: string | null) => void
  selectedType: 'all' | 'shared' | 'personal'
  setSelectedType: (type: 'all' | 'shared' | 'personal') => void
  minAmount: number | null
  setMinAmount: (amount: number | null) => void
  maxAmount: number | null
  setMaxAmount: (amount: number | null) => void
  activeFilterCount: number
  onClearAllFilters: () => void
  optimisticIds?: string[]
}

export function EnhancedRecentExpenses({
  expenses,
  users,
  onEdit,
  onDelete,
  onDeleteRecurring,
  selectedUser,
  setSelectedUser,
  selectedCategory,
  setSelectedCategory,
  selectedType,
  setSelectedType,
  minAmount,
  setMinAmount,
  maxAmount,
  setMaxAmount,
  activeFilterCount,
  onClearAllFilters,
  optimisticIds = [],
}: EnhancedRecentExpensesProps) {
  const [showFilters, setShowFilters] = useState(false)

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-sm font-semibold">Ledger</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">Search, filter, and export this month</p>
        </div>
        <ExportDialog users={users} />
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter className="mr-2 h-4 w-4" />
              Filters
              {activeFilterCount > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {activeFilterCount}
                </Badge>
              )}
              {showFilters ? (
                <ChevronUp className="ml-2 h-4 w-4" />
              ) : (
                <ChevronDown className="ml-2 h-4 w-4" />
              )}
            </Button>
            {activeFilterCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onClearAllFilters}
                className="text-xs"
              >
                <X className="mr-1 h-4 w-4" />
                Clear all
              </Button>
            )}
          </div>

          {showFilters && (
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-muted/40 p-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="filter-user" className="text-sm font-medium">Member</Label>
                <Select
                  value={selectedUser || "all"}
                  onValueChange={(value) => setSelectedUser(value === "all" ? null : value)}
                >
                  <SelectTrigger id="filter-user" className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All members</SelectItem>
                    {users.map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        <div className="flex items-center gap-2">
                          <div
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: user.color }}
                          />
                          {user.name}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="filter-category" className="text-sm font-medium">Category</Label>
                <Select
                  value={selectedCategory || "all"}
                  onValueChange={(value) => setSelectedCategory(value === "all" ? null : value)}
                >
                  <SelectTrigger id="filter-category" className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-[280px]">
                    <SelectItem value="all">All categories</SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        <div className="flex items-center gap-2">
                          <span className="text-base">{cat.icon}</span>
                          <div
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: cat.color }}
                          />
                          {cat.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="filter-type" className="text-sm font-medium">Type</Label>
                <Select
                  value={selectedType}
                  onValueChange={(value) => setSelectedType(value as 'all' | 'shared' | 'personal')}
                >
                  <SelectTrigger id="filter-type" className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All expenses</SelectItem>
                    <SelectItem value="shared">Shared only</SelectItem>
                    <SelectItem value="personal">Personal only</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="filter-min" className="text-sm font-medium">Min amount</Label>
                <Input
                  id="filter-min"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="$0.00"
                  value={minAmount ?? ""}
                  onChange={(e) => setMinAmount(e.target.value ? parseFloat(e.target.value) : null)}
                  className="h-9"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="filter-max" className="text-sm font-medium">Max amount</Label>
                <Input
                  id="filter-max"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="$999.99"
                  value={maxAmount ?? ""}
                  onChange={(e) => setMaxAmount(e.target.value ? parseFloat(e.target.value) : null)}
                  className="h-9"
                />
              </div>
            </div>
          )}
        </div>

        <ExpenseDataTable
          expenses={expenses}
          onEdit={onEdit}
          onDelete={onDelete}
          onDeleteRecurring={onDeleteRecurring}
          optimisticIds={optimisticIds}
        />
      </CardContent>
    </Card>
  )
}
