"use client"

/**
 * Liabilities Section Component
 *
 * Displays all liabilities (debts) grouped by category with add/edit/delete functionality.
 */

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Plus, Pencil, Trash2, TrendingDown } from "lucide-react"
import type { LiabilitiesByCategory } from "@/lib/types/networth"
import type { Liability } from "@/lib/types/networth"
import { getLiabilityCategoryLabel } from "@/lib/networth/categories"

interface LiabilitiesSectionProps {
  liabilitiesByCategory: LiabilitiesByCategory[]
  totalLiabilities: number
  onAdd: () => void
  onEdit: (liability: Liability) => void
  onDelete: (id: string) => void
}

export function LiabilitiesSection({
  liabilitiesByCategory,
  totalLiabilities,
  onAdd,
  onEdit,
  onDelete,
}: LiabilitiesSectionProps) {
  return (
    <Card className="border border-border bg-card shadow-sm dark:border-border">
      <CardContent className="pt-6">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-2 rounded-lg bg-terracotta-muted">
              <TrendingDown className="h-5 w-5 text-terracotta" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base md:text-lg font-semibold text-foreground">Liabilities</h2>
              <p className="text-xs md:text-sm text-muted-foreground truncate">
                Total: ${totalLiabilities.toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>
          <Button
            onClick={onAdd}
            size="sm"
            className="flex items-center shrink-0 text-xs md:text-sm "
          >
            <Plus className="h-4 w-4 mr-1" />
            Add Liability
          </Button>
        </div>

        {/* Liabilities List (Grouped by Category) */}
        {liabilitiesByCategory.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p className="text-sm">No liabilities added yet</p>
            <p className="text-xs mt-1">Click "Add Liability" to get started</p>
          </div>
        ) : (
          <div className="space-y-4">
            {liabilitiesByCategory.map((categoryGroup) => (
              <div key={categoryGroup.category}>
                {/* Category Header */}
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    {getLiabilityCategoryLabel(categoryGroup.category)}
                  </h3>
                  <span className="text-sm font-medium text-terracotta">
                    ${categoryGroup.total.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                  </span>
                </div>

                {/* Liabilities in Category */}
                <div className="space-y-2">
                  {categoryGroup.items.map((liability) => (
                    <div
                      key={liability.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-lg bg-muted border border-border hover:border-border transition-colors"
                    >
                      <div className="flex-1 min-w-0 mr-3">
                        <p className="font-medium text-foreground truncate">{liability.name}</p>
                        <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                          {liability.interestRate != null && (
                            <span>{liability.interestRate.toFixed(2)}% APR</span>
                          )}
                          {liability.minimumPayment != null && (
                            <span>
                              ${liability.minimumPayment.toLocaleString("en-US", {
                                minimumFractionDigits: 2,
                              })}{" "}
                              min. payment
                            </span>
                          )}
                        </div>
                        {liability.notes && (
                          <p className="text-xs text-muted-foreground mt-1 truncate">{liability.notes}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 md:gap-4 shrink-0">
                        <span className="text-sm font-semibold text-foreground whitespace-nowrap">
                          ${liability.balance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                        </span>
                        <div className="flex items-center gap-1.5 md:gap-2">
                          <button
                            onClick={() => onEdit(liability)}
                            className="p-2.5 md:p-2 rounded-lg hover:bg-muted dark:hover:bg-muted text-muted-foreground hover:text-foreground dark:hover:text-foreground transition-colors"
                            aria-label={`Edit ${liability.name}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => onDelete(liability.id)}
                            className="p-2.5 md:p-2 rounded-lg hover:bg-terracotta-muted text-muted-foreground hover:text-terracotta transition-colors"
                            aria-label={`Delete ${liability.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
