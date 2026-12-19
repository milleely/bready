"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { PageHeader } from "@/components/ui/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { categories, formatCurrency } from "@/lib/utils"
import { toCalendarDateString } from "@/lib/dates"
import { toast } from "sonner"
import { Upload } from "lucide-react"

interface User {
  id: string
  name: string
  color: string
}

interface ImportedTransaction {
  id: string
  date: string
  amount: number
  description: string
  category: string
  userId: string
  isShared: boolean
  included: boolean
  skipReason: string | null
  duplicateKind: string
  needsReview: boolean
}

interface StatementImport {
  id: string
  status: string
  sourceType: string
  fileName: string | null
  warningText: string | null
  transactions: ImportedTransaction[]
}

export function ImportPageContent({ importId }: { importId?: string }) {
  const [users, setUsers] = useState<User[]>([])
  const [userId, setUserId] = useState("")
  const [isShared, setIsShared] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [current, setCurrent] = useState<StatementImport | null>(null)
  const [recent, setRecent] = useState<Array<{ id: string; status: string; fileName: string | null; createdAt: string }>>([])
  const [commitResult, setCommitResult] = useState<{ createdCount: number; months: string[] } | null>(null)

  const loadUsers = async () => {
    const response = await fetch("/api/users")
    const data = await response.json()
    setUsers(data)
    if (data[0]?.id) setUserId((currentId) => currentId || data[0].id)
  }

  const loadRecent = async () => {
    const response = await fetch("/api/imports")
    if (response.ok) setRecent(await response.json())
  }

  const loadImport = async (id: string) => {
    const response = await fetch(`/api/imports/${id}`)
    if (!response.ok) {
      toast.error("Could not load that import")
      return
    }
    const data = await response.json()
    setCurrent(data.import)
  }

  useEffect(() => {
    loadUsers()
    loadRecent()
  }, [])

  useEffect(() => {
    if (importId) loadImport(importId)
  }, [importId])

  const totals = useMemo(() => {
    if (!current) return { included: 0, skipped: 0, amount: 0 }
    const includedRows = current.transactions.filter((row) => row.included)
    return {
      included: includedRows.length,
      skipped: current.transactions.length - includedRows.length,
      amount: includedRows.reduce((sum, row) => sum + row.amount, 0),
    }
  }, [current])

  const handleUpload = async () => {
    if (!file) {
      toast.error("Choose a CSV, PDF, or screenshot first")
      return
    }
    setLoading(true)
    try {
      const form = new FormData()
      form.set("file", file)
      form.set("userId", userId)
      form.set("isShared", String(isShared))
      const response = await fetch("/api/imports", { method: "POST", body: form })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Upload failed")
      setCurrent(data.import)
      setCommitResult(null)
      window.history.replaceState(null, "", `/import?id=${data.import.id}`)
      await loadRecent()
      toast.success(`Parsed ${data.import.transactions.length} transactions`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed")
    } finally {
      setLoading(false)
    }
  }

  const patchRow = async (transactionId: string, patch: Record<string, unknown>) => {
    if (!current) return
    const response = await fetch(`/api/imports/${current.id}/transactions/${transactionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    })
    const data = await response.json()
    if (!response.ok) {
      toast.error(data.error || "Could not update row")
      return
    }
    setCurrent({
      ...current,
      transactions: current.transactions.map((row) => (row.id === transactionId ? { ...row, ...data } : row)),
    })
  }

  const handleCommit = async () => {
    if (!current) return
    setLoading(true)
    try {
      const response = await fetch(`/api/imports/${current.id}/commit`, { method: "POST" })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Commit failed")
      setCommitResult({ createdCount: data.createdCount, months: data.months })
      await loadImport(current.id)
      await loadRecent()
      toast.success(`Saved ${data.createdCount} expenses`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Commit failed")
    } finally {
      setLoading(false)
    }
  }

  const handleUndo = async () => {
    if (!current) return
    setLoading(true)
    try {
      const response = await fetch(`/api/imports/${current.id}/undo`, { method: "POST" })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Undo failed")
      await loadImport(current.id)
      toast.success(`Removed ${data.deletedCount} imported expenses`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Undo failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Import"
        description="Upload a statement or screenshot, review the rows, then save."
      />

      <Card className="border border-stone-200 dark:border-stone-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Upload className="h-5 w-5" />
            New statement
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="statement-file">CSV, PDF, or screenshot</Label>
            <Input
              id="statement-file"
              type="file"
              accept=".csv,.pdf,image/*"
              onChange={(event) => setFile(event.target.files?.[0] || null)}
            />
          </div>
          <div className="space-y-2">
            <Label>Member</Label>
            <Select value={userId} onValueChange={setUserId}>
              <SelectTrigger>
                <SelectValue placeholder="Choose member" />
              </SelectTrigger>
              <SelectContent>
                {users.map((user) => (
                  <SelectItem key={user.id} value={user.id}>{user.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={isShared} onCheckedChange={(value) => setIsShared(value === true)} />
            Mark imported expenses as shared
          </label>
          <div>
            <Button onClick={handleUpload} disabled={loading}>
              {loading ? "Parsing..." : "Parse statement"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {current && (
        <Card className="border border-stone-200 dark:border-stone-800">
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-lg">
              Review {current.fileName || current.sourceType}
            </CardTitle>
            <div className="flex flex-wrap gap-2 text-sm text-stone-600 dark:text-stone-400">
              <span>{totals.included} included</span>
              <span>{totals.skipped} skipped</span>
              <span>{formatCurrency(totals.amount)}</span>
              <Badge variant="outline">{current.status}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {current.warningText && (
              <p className="text-sm text-amber-800 dark:text-amber-300">{current.warningText}</p>
            )}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b text-left text-stone-500">
                    <th className="py-2 pr-2">Include</th>
                    <th className="py-2 pr-2">Date</th>
                    <th className="py-2 pr-2">Description</th>
                    <th className="py-2 pr-2">Amount</th>
                    <th className="py-2 pr-2">Category</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {current.transactions.map((row) => (
                    <tr key={row.id} className="border-b border-stone-100 dark:border-stone-800">
                      <td className="py-2 pr-2">
                        <Checkbox
                          checked={row.included}
                          disabled={current.status !== "review"}
                          onCheckedChange={(value) => patchRow(row.id, { included: value === true })}
                        />
                      </td>
                      <td className="py-2 pr-2 whitespace-nowrap">{toCalendarDateString(row.date)}</td>
                      <td className="py-2 pr-2">{row.description}</td>
                      <td className="py-2 pr-2 whitespace-nowrap">{formatCurrency(row.amount)}</td>
                      <td className="py-2 pr-2">
                        <Select
                          value={row.category}
                          disabled={current.status !== "review"}
                          onValueChange={(value) => patchRow(row.id, { category: value })}
                        >
                          <SelectTrigger className="h-8 w-[160px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {categories.map((category) => (
                              <SelectItem key={category.value} value={category.value}>
                                {category.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="py-2">
                        {row.duplicateKind !== "none" && (
                          <Badge variant="outline">{row.duplicateKind} duplicate</Badge>
                        )}
                        {row.needsReview && <Badge variant="outline">needs review</Badge>}
                        {row.skipReason && <span className="ml-2 text-xs text-stone-500">{row.skipReason}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap gap-2">
              {current.status === "review" && (
                <Button onClick={handleCommit} disabled={loading || totals.included === 0}>
                  Save included expenses
                </Button>
              )}
              {current.status === "committed" && (
                <Button variant="outline" onClick={handleUndo} disabled={loading}>
                  Undo this import
                </Button>
              )}
              {commitResult?.months[0] && (
                <Button variant="outline" asChild>
                  <Link href={`/expenses?month=${commitResult.months[0]}`}>
                    View {commitResult.months[0]} expenses
                  </Link>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {recent.length > 0 && (
        <Card className="border border-stone-200 dark:border-stone-800">
          <CardHeader>
            <CardTitle className="text-lg">Recent imports</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {recent.map((item) => (
              <button
                key={item.id}
                className="flex w-full items-center justify-between rounded-md border border-stone-200 px-3 py-2 text-left text-sm dark:border-stone-800"
                onClick={() => {
                  loadImport(item.id)
                  window.history.replaceState(null, "", `/import?id=${item.id}`)
                }}
              >
                <span>{item.fileName || item.id}</span>
                <span className="text-stone-500">{item.status}</span>
              </button>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
