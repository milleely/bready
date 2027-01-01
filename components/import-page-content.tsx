"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { PageHeader } from "@/components/ui/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { EmptyState } from "@/components/ui/empty-state"
import { categories, formatCurrency, cn } from "@/lib/utils"
import { toCalendarDateString } from "@/lib/dates"
import { toast } from "sonner"
import { AlertTriangle, FileUp, ImagePlus, Trash2, Upload } from "lucide-react"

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
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [current, setCurrent] = useState<StatementImport | null>(null)
  const [recent, setRecent] = useState<Array<{ id: string; status: string; fileName: string | null; createdAt: string }>>([])
  const [commitResult, setCommitResult] = useState<{ createdCount: number; months: string[] } | null>(null)
  const [dragActive, setDragActive] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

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
    if (!current) return { included: 0, skipped: 0, amount: 0, review: 0, duplicates: 0 }
    const includedRows = current.transactions.filter((row) => row.included)
    return {
      included: includedRows.length,
      skipped: current.transactions.length - includedRows.length,
      amount: includedRows.reduce((sum, row) => sum + row.amount, 0),
      review: current.transactions.filter((row) => row.needsReview).length,
      duplicates: current.transactions.filter((row) => row.duplicateKind !== "none").length,
    }
  }, [current])

  const chooseFile = (next: File | null) => {
    setUploadError(null)
    setFile(next)
  }

  const handleUpload = async () => {
    if (!file) {
      setUploadError("Choose a CSV, PDF, or screenshot first.")
      return
    }
    if (file.size === 0) {
      setUploadError("That file is empty. Export the statement again and retry.")
      return
    }
    setLoading(true)
    setUploadError(null)
    try {
      const form = new FormData()
      form.set("file", file)
      form.set("userId", userId)
      form.set("isShared", String(isShared))
      const response = await fetch("/api/imports", { method: "POST", body: form })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Upload failed")
      if (!data.import?.transactions?.length) {
        setCurrent(data.import)
        setUploadError("The file parsed, but no transactions were found.")
      } else {
        setCurrent(data.import)
        toast.success(`Parsed ${data.import.transactions.length} transactions`)
      }
      setCommitResult(null)
      window.history.replaceState(null, "", `/import?id=${data.import.id}`)
      await loadRecent()
    } catch (error) {
      const message = error instanceof Error ? error.message : "Upload failed"
      setUploadError(message)
      toast.error(message)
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

  const handleUndo = async (importIdToUndo = current?.id) => {
    if (!importIdToUndo) return
    if (!confirm("Undo this import? This deletes the expenses that this import created.")) return
    setLoading(true)
    try {
      const response = await fetch(`/api/imports/${importIdToUndo}/undo`, { method: "POST" })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Undo failed")
      if (current?.id === importIdToUndo) await loadImport(importIdToUndo)
      await loadRecent()
      toast.success(`Removed ${data.deletedCount} imported expenses`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Undo failed")
    } finally {
      setLoading(false)
    }
  }

  const handleDiscard = async (importIdToDiscard = current?.id) => {
    if (!importIdToDiscard) return
    if (!confirm("Discard this import? Staged rows will be deleted and no expenses will be created.")) return
    setLoading(true)
    try {
      const response = await fetch(`/api/imports/${importIdToDiscard}`, { method: "DELETE" })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Could not discard import")
      if (current?.id === importIdToDiscard) {
        setCurrent(null)
        setCommitResult(null)
        window.history.replaceState(null, "", "/import")
      }
      await loadRecent()
      toast.success("Import discarded")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not discard import")
    } finally {
      setLoading(false)
    }
  }

  const handleRemoveRow = async (transactionId: string) => {
    if (!current) return
    if (!confirm("Remove this row from the import? It will not be saved as an expense.")) return
    const response = await fetch(`/api/imports/${current.id}/transactions/${transactionId}`, {
      method: "DELETE",
    })
    const data = await response.json()
    if (!response.ok) {
      toast.error(data.error || "Could not remove row")
      return
    }
    setCurrent({
      ...current,
      transactions: current.transactions.filter((row) => row.id !== transactionId),
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Import"
        description="Upload a statement or screenshot, review the rows, then save."
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Upload className="h-4 w-4" />
            New statement
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <input
            ref={fileInputRef}
            id="statement-file"
            type="file"
            accept=".csv,.pdf,image/*"
            capture={undefined}
            className="sr-only"
            onChange={(event) => chooseFile(event.target.files?.[0] || null)}
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(event) => {
              event.preventDefault()
              setDragActive(true)
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(event) => {
              event.preventDefault()
              setDragActive(false)
              chooseFile(event.dataTransfer.files?.[0] || null)
            }}
            className={cn(
              "flex min-h-[168px] w-full flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-4 py-8 text-center transition-colors",
              dragActive ? "border-primary bg-accent" : "border-border bg-muted/40 hover:bg-muted"
            )}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-background ring-1 ring-border">
              {file?.type.startsWith("image/") ? <ImagePlus className="h-5 w-5 text-primary" /> : <FileUp className="h-5 w-5 text-primary" />}
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">
                {file ? file.name : "Drop a CSV, PDF, or screenshot"}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Tap to browse files or your camera roll. Large tap targets work well on phones.
              </p>
            </div>
          </button>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Member</Label>
              <Select value={userId} onValueChange={setUserId}>
                <SelectTrigger className="h-11">
                  <SelectValue placeholder="Choose member" />
                </SelectTrigger>
                <SelectContent>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id}>{user.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <label className="flex min-h-11 items-center gap-3 rounded-lg border border-border px-3 text-sm">
              <Checkbox checked={isShared} onCheckedChange={(value) => setIsShared(value === true)} />
              Mark imported expenses as shared
            </label>
          </div>

          {uploadError && (
            <div className="flex items-start gap-2 rounded-lg border border-terracotta/30 bg-terracotta-muted px-3 py-2 text-sm text-terracotta dark:border-terracotta/40 dark:bg-terracotta-muted dark:text-terracotta">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{uploadError}</p>
            </div>
          )}

          <Button onClick={handleUpload} disabled={loading} className="h-11 w-full sm:w-auto">
            {loading ? "Parsing..." : "Parse statement"}
          </Button>
        </CardContent>
      </Card>

      {current && (
        <Card>
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-sm font-semibold">
              Review {current.fileName || current.sourceType}
            </CardTitle>
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span className="tabular-nums">{totals.included} included</span>
              <span className="tabular-nums">{totals.skipped} skipped</span>
              <span className="tabular-nums">{formatCurrency(totals.amount)}</span>
              <Badge variant="outline">{current.status}</Badge>
              {current.status === "review" && (
                <Button
                  variant="outline"
                  onClick={() => handleDiscard()}
                  disabled={loading}
                  className="h-9 text-terracotta hover:text-terracotta"
                >
                  Discard import
                </Button>
              )}
              {current.status === "committed" && (
                <Button variant="outline" onClick={() => handleUndo()} disabled={loading} className="h-9">
                  Undo import
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {current.warningText && (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-foreground dark:border-amber-900 dark:bg-amber-950/30 dark:text-foreground">
                {current.warningText}
              </p>
            )}

            {current.transactions.length === 0 ? (
              <EmptyState
                icon={AlertTriangle}
                title="No transactions found"
                description="This file parsed without rows. Try another export, or add expenses manually."
                className="rounded-lg border border-border"
              />
            ) : (
              <>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[720px] text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-muted-foreground">
                        <th className="py-2 pr-2 font-medium">Include</th>
                        <th className="py-2 pr-2 font-medium">Date</th>
                        <th className="py-2 pr-2 font-medium">Description</th>
                        <th className="py-2 pr-2 font-medium">Amount</th>
                        <th className="py-2 pr-2 font-medium">Category</th>
                        <th className="py-2 pr-2 font-medium">Status</th>
                        {current.status === "review" && <th className="py-2 font-medium">Remove</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {current.transactions.map((row) => (
                        <tr key={row.id} className="border-b border-border">
                          <td className="py-2 pr-2">
                            <Checkbox
                              checked={row.included}
                              disabled={current.status !== "review"}
                              onCheckedChange={(value) => patchRow(row.id, { included: value === true })}
                            />
                          </td>
                          <td className="whitespace-nowrap py-2 pr-2 tabular-nums">{toCalendarDateString(row.date)}</td>
                          <td className="py-2 pr-2">{row.description}</td>
                          <td className="whitespace-nowrap py-2 pr-2 tabular-nums">{formatCurrency(row.amount)}</td>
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
                          <td className="py-2 pr-2">
                            <RowBadges row={row} />
                          </td>
                          {current.status === "review" && (
                            <td className="py-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-terracotta"
                                onClick={() => handleRemoveRow(row.id)}
                                aria-label={`Remove ${row.description}`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="space-y-3 md:hidden">
                  {current.transactions.map((row) => (
                    <div key={row.id} className="rounded-xl border border-border p-3">
                      <div className="flex items-start justify-between gap-3">
                        <label className="flex items-start gap-3">
                          <Checkbox
                            className="mt-1"
                            checked={row.included}
                            disabled={current.status !== "review"}
                            onCheckedChange={(value) => patchRow(row.id, { included: value === true })}
                          />
                          <div>
                            <p className="text-sm font-medium text-foreground">{row.description}</p>
                            <p className="text-xs tabular-nums text-muted-foreground">{toCalendarDateString(row.date)}</p>
                          </div>
                        </label>
                        <span className="text-sm font-semibold tabular-nums">{formatCurrency(row.amount)}</span>
                      </div>
                      <div className="mt-3">
                        <Select
                          value={row.category}
                          disabled={current.status !== "review"}
                          onValueChange={(value) => patchRow(row.id, { category: value })}
                        >
                          <SelectTrigger className="h-11">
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
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <RowBadges row={row} />
                        {current.status === "review" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-9 text-muted-foreground hover:text-terracotta"
                            onClick={() => handleRemoveRow(row.id)}
                          >
                            Remove
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            <div className="flex flex-wrap gap-2">
              {current.status === "review" && (
                <>
                  <Button onClick={handleCommit} disabled={loading || totals.included === 0} className="h-11">
                    Save included expenses
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => handleDiscard()}
                    disabled={loading}
                    className="h-11 text-terracotta hover:text-terracotta"
                  >
                    Discard import
                  </Button>
                </>
              )}
              {current.status === "committed" && (
                <Button variant="outline" onClick={() => handleUndo()} disabled={loading} className="h-11">
                  Undo import and delete created expenses
                </Button>
              )}
              {commitResult?.months[0] && (
                <Button variant="outline" asChild className="h-11">
                  <Link href={`/expenses?month=${commitResult.months[0]}`}>
                    View {commitResult.months[0]} expenses
                  </Link>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {recent.length === 0 && !current ? (
        <EmptyState
          icon={Upload}
          title="No imports yet"
          description="CSV exports, PDF statements, and phone screenshots all work here."
          className="rounded-xl border border-border bg-card"
        />
      ) : recent.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-semibold">Recent imports</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {recent.map((item) => (
              <div
                key={item.id}
                className="flex min-h-12 w-full items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm"
              >
                <button
                  className="flex min-h-12 min-w-0 flex-1 items-center justify-between gap-2 text-left hover:opacity-80"
                  onClick={() => {
                    loadImport(item.id)
                    window.history.replaceState(null, "", `/import?id=${item.id}`)
                  }}
                >
                  <span className="truncate">{item.fileName || item.id}</span>
                  <Badge variant="outline">{item.status}</Badge>
                </button>
                {item.status === "review" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-9 shrink-0 text-terracotta hover:text-terracotta"
                    onClick={() => handleDiscard(item.id)}
                    disabled={loading}
                  >
                    Discard
                  </Button>
                )}
                {item.status === "committed" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-9 shrink-0"
                    onClick={() => handleUndo(item.id)}
                    disabled={loading}
                  >
                    Undo
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}

function RowBadges({ row }: { row: ImportedTransaction }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {row.duplicateKind !== "none" && (
        <Badge variant="outline">{row.duplicateKind} duplicate</Badge>
      )}
      {row.needsReview && <Badge variant="outline">Needs review</Badge>}
      {row.skipReason && <span className="text-xs text-muted-foreground">{row.skipReason}</span>}
    </div>
  )
}
