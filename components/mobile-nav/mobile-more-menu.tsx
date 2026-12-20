"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Settings, Scale, Wallet, X } from "lucide-react"
import { cn } from "@/lib/utils"

interface MoreMenuItem {
  title: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  description: string
}

const moreMenuItems: MoreMenuItem[] = [
  {
    title: "Settlements",
    href: "/settlements",
    icon: Scale,
    description: "Balance and settle shared expenses",
  },
  {
    title: "Net Worth",
    href: "/networth",
    icon: Wallet,
    description: "Assets, liabilities, and 50/30/20",
  },
  {
    title: "Settings",
    href: "/settings",
    icon: Settings,
    description: "Manage household and preferences",
  },
]

interface MobileMoreMenuProps {
  isOpen: boolean
  onClose: () => void
  month?: string | null
}

export function MobileMoreMenu({ isOpen, onClose, month }: MobileMoreMenuProps) {
  const pathname = usePathname()

  if (!isOpen) return null

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/40 md:hidden animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className={cn(
          "fixed bottom-0 left-0 right-0 z-50 rounded-t-2xl border-t border-border bg-card shadow-2xl md:hidden transition-transform duration-300 ease-out",
          isOpen ? "translate-y-0" : "translate-y-full"
        )}
        role="dialog"
        aria-modal="true"
        aria-label="More menu"
      >
        <div className="flex justify-center pt-3 pb-2">
          <div className="h-1 w-12 rounded-full bg-border" />
        </div>

        <div className="flex items-center justify-between border-b border-border px-6 pb-4">
          <h2 className="text-lg font-semibold text-foreground">More</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-2 transition-colors hover:bg-muted"
            aria-label="Close menu"
          >
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>

        <nav className="p-4 pb-6">
          {moreMenuItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/')

            return (
              <Link
                key={item.href}
                href={month ? `${item.href}?month=${month}` : item.href}
                onClick={onClose}
                className={cn(
                  "flex items-center gap-4 rounded-xl px-4 py-4 transition-colors",
                  isActive
                    ? "bg-accent text-accent-foreground"
                    : "text-foreground hover:bg-muted"
                )}
              >
                <div className={cn(
                  "rounded-lg p-2.5",
                  isActive ? "bg-background" : "bg-muted"
                )}>
                  <Icon className={cn("h-5 w-5", isActive ? "text-primary" : "text-muted-foreground")} />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold">{item.title}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {item.description}
                  </div>
                </div>
              </Link>
            )
          })}
        </nav>

        <div className="pb-[env(safe-area-inset-bottom)]" />
      </div>
    </>
  )
}
