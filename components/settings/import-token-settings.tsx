"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"

interface TokenRow {
  id: string
  name: string
  tokenPrefix: string
  lastUsedAt: string | null
  revokedAt: string | null
  createdAt: string
}

export function ImportTokenSettings() {
  const [tokens, setTokens] = useState<TokenRow[]>([])
  const [name, setName] = useState("Assistant")
  const [createdToken, setCreatedToken] = useState<string | null>(null)

  const load = async () => {
    const response = await fetch("/api/import-tokens")
    if (response.ok) setTokens(await response.json())
  }

  useEffect(() => {
    load()
  }, [])

  const createToken = async () => {
    const response = await fetch("/api/import-tokens", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    })
    const data = await response.json()
    if (!response.ok) {
      toast.error(data.error || "Could not create token")
      return
    }
    setCreatedToken(data.token)
    await load()
  }

  const revoke = async (id: string) => {
    const response = await fetch(`/api/import-tokens/${id}`, { method: "DELETE" })
    if (!response.ok) {
      toast.error("Could not revoke token")
      return
    }
    await load()
  }

  return (
    <Card className="border border-stone-200 bg-card shadow-sm dark:border-stone-800">
      <CardHeader>
        <CardTitle>Assistant import tokens</CardTitle>
        <CardDescription>
          Create a token so an assistant can upload statements to `/api/v1/imports`. The plaintext token is shown once.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input value={name} onChange={(event) => setName(event.target.value)} />
          <Button onClick={createToken}>Create token</Button>
        </div>
        {createdToken && (
          <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm dark:border-amber-800 dark:bg-amber-950/30">
            Copy this token now: <code className="break-all">{createdToken}</code>
          </div>
        )}
        <div className="space-y-2">
          {tokens.map((token) => (
            <div key={token.id} className="flex items-center justify-between rounded-md border border-stone-200 px-3 py-2 text-sm dark:border-stone-800">
              <div>
                <div className="font-medium">{token.name}</div>
                <div className="text-stone-500">{token.tokenPrefix}… {token.revokedAt ? "revoked" : "active"}</div>
              </div>
              {!token.revokedAt && (
                <Button variant="outline" size="sm" onClick={() => revoke(token.id)}>Revoke</Button>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
