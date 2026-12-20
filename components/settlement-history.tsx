"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { ChevronDown, ChevronUp, History, Trash2, ArrowRight } from "lucide-react"
import { formatCurrency } from "@/lib/utils"
import { useState, useEffect } from "react"

interface SettlementHistoryItem {
  id: string
  from: {
    id: string
    name: string
    color: string
  }
  to: {
    id: string
    name: string
    color: string
  }
  amount: number
  date: string // ISO timestamp
  month: string
  note: string | null
}

interface SettlementHistoryProps {
  history: SettlementHistoryItem[]
  onUnmark: (settlementId: string) => Promise<void>
}

export function SettlementHistory({ history, onUnmark }: SettlementHistoryProps) {
  const [historyOpen, setHistoryOpen] = useState(() => {
    // Load from localStorage or default to false (collapsed)
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('settlement-history-open')
      return stored !== null ? stored === 'true' : false
    }
    return false
  })
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Persist history open state to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('settlement-history-open', String(historyOpen))
    }
  }, [historyOpen])

  const handleUnmark = async (settlementId: string, fromName: string, toName: string, amount: number) => {
    const confirmed = confirm(
      `Are you sure you want to unmark this settlement?\n\n${fromName} → ${toName}: ${formatCurrency(amount)}\n\nThis will make the settlement pending again.`
    )

    if (!confirmed) return

    setDeletingId(settlementId)
    try {
      await onUnmark(settlementId)
    } finally {
      setDeletingId(null)
    }
  }

  const formatDate = (isoDate: string) => {
    const date = new Date(isoDate)
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const hasHistory = history.length > 0

  return (
    <Collapsible open={historyOpen} onOpenChange={setHistoryOpen}>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <History className="h-5 w-5 text-muted-foreground" />
              <CardTitle className="text-foreground">
                Settlement History
                {hasHistory && (
                  <span className="ml-2 text-sm font-normal text-muted-foreground">
                    ({history.length} {history.length === 1 ? 'payment' : 'payments'})
                  </span>
                )}
              </CardTitle>
            </div>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="sm" className="hover:bg-muted dark:hover:bg-muted">
                {historyOpen ? (
                  <>
                    <ChevronUp className="h-4 w-4 mr-2" />
                    Hide
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-4 w-4 mr-2" />
                    Show
                  </>
                )}
              </Button>
            </CollapsibleTrigger>
          </div>
        </CardHeader>
        <CollapsibleContent>
          <CardContent>
            {hasHistory ? (
              <div className="rounded-lg border border-border bg-muted/40">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent border-border">
                      <TableHead className="text-foreground">Date Paid</TableHead>
                      <TableHead className="text-foreground">From → To</TableHead>
                      <TableHead className="text-right text-foreground">Amount</TableHead>
                      <TableHead className="text-right text-foreground">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {history.map((settlement) => (
                      <TableRow key={settlement.id} className="hover:bg-muted/50 dark:hover:bg-muted/50 border-border">
                        <TableCell className="text-muted-foreground font-medium">
                          {formatDate(settlement.date)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-2">
                              <div
                                className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold shadow-sm"
                                style={{ backgroundColor: settlement.from.color }}
                              >
                                {settlement.from.name.charAt(0).toUpperCase()}
                              </div>
                              <span className="text-foreground font-medium">
                                {settlement.from.name}
                              </span>
                            </div>
                            <ArrowRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                            <div className="flex items-center gap-2">
                              <div
                                className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold shadow-sm"
                                style={{ backgroundColor: settlement.to.color }}
                              >
                                {settlement.to.name.charAt(0).toUpperCase()}
                              </div>
                              <span className="text-foreground font-medium">
                                {settlement.to.name}
                              </span>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-right text-foreground font-semibold">
                          {formatCurrency(settlement.amount)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleUnmark(settlement.id, settlement.from.name, settlement.to.name, settlement.amount)}
                            disabled={deletingId === settlement.id}
                            className="text-terracotta hover:text-terracotta hover:bg-terracotta-muted"
                          >
                            {deletingId === settlement.id ? (
                              "Unmarking..."
                            ) : (
                              <>
                                <Trash2 className="h-4 w-4 mr-1" />
                                Unmark
                              </>
                            )}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-8 bg-muted/40 rounded-lg border border-border">
                <History className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground font-medium mb-1">No settlement history</p>
                <p className="text-sm text-muted-foreground dark:text-muted-foreground">
                  Completed settlements for this month will appear here
                </p>
              </div>
            )}
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  )
}
