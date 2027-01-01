'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'

const AUTO_RETRY_KEY = 'bready-error-auto-retry-at'
const AUTO_RETRY_WINDOW_MS = 10_000

export default function Error({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const [retrying, setRetrying] = useState(true)

  useEffect(() => {
    const lastRetryAt = Number(sessionStorage.getItem(AUTO_RETRY_KEY) || '0')
    const recentlyRetried = Date.now() - lastRetryAt < AUTO_RETRY_WINDOW_MS
    if (recentlyRetried) {
      setRetrying(false)
      return
    }

    sessionStorage.setItem(AUTO_RETRY_KEY, String(Date.now()))
    const timer = window.setTimeout(() => {
      reset()
    }, 1200)

    return () => window.clearTimeout(timer)
  }, [reset])

  return (
    <div className="min-h-screen flex items-center justify-center p-8 bg-background">
      <div className="surface-card max-w-md w-full rounded-xl border border-border p-6">
        <h1 className="text-xl font-semibold text-foreground mb-2">
          {retrying ? 'Waking the database…' : 'Bready could not load'}
        </h1>
        <p className="text-sm text-muted-foreground mb-6">
          {retrying
            ? 'The first load after a quiet period can take a moment. Retrying automatically.'
            : 'Please try again. If this keeps happening, refresh the page in a few seconds.'}
        </p>
        {!retrying && (
          <Button
            type="button"
            onClick={() => {
              sessionStorage.setItem(AUTO_RETRY_KEY, String(Date.now()))
              reset()
            }}
          >
            Try again
          </Button>
        )}
      </div>
    </div>
  )
}
