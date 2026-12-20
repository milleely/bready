"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { UserButton } from "@clerk/nextjs"
import { SidebarNav } from "@/components/sidebar/sidebar-nav"
import { MobileNav } from "@/components/mobile-nav/mobile-nav"
import { BreadyLogo } from "@/components/bready-logo"
import { ExpenseForm } from "@/components/expense-form"
import { MonthSelector } from "@/components/month-selector"
import { MobileMonthBar } from "@/components/mobile-month-bar"
import { KeyboardShortcutsNavigation } from "@/components/keyboard-shortcuts-dialog"
import { ThemeToggle } from "@/components/theme-toggle"
import { PageTransition } from "@/components/ui/page-transition"
import { X, Plus, ChevronLeft, ChevronRight, Settings as SettingsIcon, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface SidebarLayoutProps {
  children: React.ReactNode
  selectedMonth: string
  onMonthChange: (month: string) => void
}

interface User {
  id: string
  name: string
  color: string
}

export function SidebarLayout({ children, selectedMonth, onMonthChange }: SidebarLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [storedCollapsed, setStoredCollapsed] = useState(false)
  const [expenseFormOpen, setExpenseFormOpen] = useState(false)
  const [users, setUsers] = useState<User[]>([])

  useEffect(() => {
    const stored = localStorage.getItem('sidebar-collapsed')
    if (stored !== null) {
      setStoredCollapsed(stored === 'true')
    }
    setMounted(true)
  }, [])

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await fetch('/api/users')
        if (response.ok) {
          const usersData = await response.json()
          setUsers(usersData)
        }
      } catch (error) {
        console.error('Failed to fetch users:', error)
      }
    }
    fetchUsers()
  }, [])

  const sidebarCollapsed = mounted ? storedCollapsed : false

  const toggleSidebar = () => {
    const newState = !sidebarCollapsed
    setStoredCollapsed(newState)
    localStorage.setItem('sidebar-collapsed', String(newState))
  }

  const pathname = usePathname()
  const settingsActive = pathname === "/settings" || pathname.startsWith("/settings/")
  const importHref = selectedMonth ? `/import?month=${selectedMonth}` : "/import"

  const persistExpense = async (expense: unknown) => {
    const response = await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(expense),
    })
    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to add expense. Please try again.')
    }
    window.dispatchEvent(new CustomEvent('expenseAdded'))
  }

  return (
    <div className="min-h-screen bg-background">
      <aside className={cn(
        "fixed left-0 top-0 z-40 hidden h-screen border-r border-border bg-card md:block transition-all duration-300",
        sidebarCollapsed ? "w-16" : "w-60"
      )}>
        <div className="flex h-full flex-col">
          <div className={cn(
            "transition-all duration-300",
            sidebarCollapsed ? "flex flex-col items-center gap-2 p-3" : "flex items-center justify-between px-4 py-4"
          )}>
            <Link href="/dashboard" className={cn("flex items-center", sidebarCollapsed ? "justify-center" : "gap-2.5")}>
              <BreadyLogo size={28} />
              {!sidebarCollapsed && (
                <span className="text-base font-semibold tracking-tight text-foreground">
                  Bready
                </span>
              )}
            </Link>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleSidebar}
              className="h-7 w-7 text-muted-foreground"
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {sidebarCollapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </Button>
          </div>

          <div className="space-y-2 px-3 pb-4">
            {!sidebarCollapsed ? (
              <>
                <Button
                  onClick={() => setExpenseFormOpen(true)}
                  className="w-full justify-start gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Add expense
                </Button>
                <Button variant="outline" className="w-full justify-start gap-2" asChild>
                  <Link href={importHref}>
                    <Upload className="h-4 w-4" />
                    Import statement
                  </Link>
                </Button>
              </>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <Button
                  onClick={() => setExpenseFormOpen(true)}
                  size="icon"
                  className="h-10 w-10"
                  aria-label="Add expense"
                  title="Add expense"
                >
                  <Plus className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" className="h-10 w-10" asChild>
                  <Link href={importHref} aria-label="Import statement" title="Import statement">
                    <Upload className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto px-3 pb-4">
            <SidebarNav collapsed={sidebarCollapsed} month={selectedMonth} />
          </div>

          <div className={cn(
            "border-t border-border",
            sidebarCollapsed ? "flex flex-col items-center gap-2 p-2" : "space-y-2 px-3 py-3"
          )}>
            <Link
              href="/settings"
              aria-current={settingsActive ? "page" : undefined}
              title={sidebarCollapsed ? "Settings" : undefined}
              className={cn(
                "group flex items-center rounded-lg text-sm font-medium transition-colors",
                settingsActive
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
                sidebarCollapsed ? "h-10 w-10 justify-center" : "gap-3 px-3 py-2"
              )}
            >
              <SettingsIcon className={cn("h-4 w-4 flex-shrink-0", settingsActive && "text-primary")} />
              {!sidebarCollapsed && <span className="flex-1 truncate">Settings</span>}
            </Link>

            <div className={cn(
              "flex items-center",
              sidebarCollapsed ? "flex-col gap-2" : "justify-between gap-2 px-2"
            )}>
              {mounted && <ThemeToggle />}
              {mounted && (
                <UserButton
                  afterSignOutUrl="/sign-in"
                  appearance={{
                    elements: {
                      avatarBox: sidebarCollapsed ? "w-8 h-8" : "w-9 h-9",
                    },
                  }}
                />
              )}
            </div>
          </div>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className="fixed left-0 top-0 h-screen w-64 bg-card shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex h-full flex-col">
              <div className="flex items-center justify-between px-5 py-5">
                <Link href="/dashboard" className="flex items-center gap-2" onClick={() => setSidebarOpen(false)}>
                  <BreadyLogo size={28} />
                  <span className="text-base font-semibold text-foreground">Bready</span>
                </Link>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSidebarOpen(false)}
                  className="h-7 w-7 md:hidden"
                  aria-label="Close sidebar"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div className="flex-1 overflow-y-auto px-3 pb-4">
                <SidebarNav month={selectedMonth} />
              </div>
            </div>
          </aside>
        </div>
      )}

      <div className={cn(
        "transition-all duration-300",
        sidebarCollapsed ? "md:ml-16" : "md:ml-60"
      )}>
        <header className="sticky top-0 z-30 border-b border-border bg-card/95 px-4 py-3 backdrop-blur md:hidden">
          <div className="mb-3 flex items-center justify-between">
            <Link href="/dashboard" className="flex items-center gap-2">
              <BreadyLogo size={24} />
              <span className="text-sm font-semibold text-foreground">Bready</span>
            </Link>
            <div className="flex items-center gap-2">
              {mounted && <ThemeToggle />}
              {mounted && (
                <UserButton
                  afterSignOutUrl="/sign-in"
                  appearance={{
                    elements: {
                      avatarBox: "w-8 h-8",
                    },
                  }}
                />
              )}
            </div>
          </div>

          <MobileMonthBar
            selectedMonth={selectedMonth}
            onMonthChange={onMonthChange}
          />
        </header>

        <header className="sticky top-0 z-30 hidden border-b border-border bg-background/90 px-6 py-3 backdrop-blur md:block">
          <div className="mx-auto flex w-full max-w-[1200px] items-center justify-between gap-4">
            <MonthSelector
              selectedMonth={selectedMonth}
              onMonthChange={onMonthChange}
            />
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link href={importHref}>
                  <Upload className="h-4 w-4" />
                  Import
                </Link>
              </Button>
              <Button size="sm" onClick={() => setExpenseFormOpen(true)}>
                <Plus className="h-4 w-4" />
                Add expense
              </Button>
            </div>
          </div>
        </header>

        <main
          id="main-content"
          className="mx-auto w-full max-w-[1200px] p-4 pb-24 sm:p-6 md:px-8 md:pb-10"
        >
          <PageTransition>{children}</PageTransition>
        </main>
      </div>

      <MobileNav month={selectedMonth} />

      <div className="fixed bottom-20 right-4 z-30 md:hidden">
        <Button
          size="icon"
          className="h-12 w-12 rounded-full shadow-lg"
          aria-label="Add expense"
          onClick={() => setExpenseFormOpen(true)}
        >
          <Plus className="h-5 w-5" />
        </Button>
      </div>

      {expenseFormOpen && (
        <ExpenseForm
          users={users}
          onSubmit={persistExpense}
          onSaveAndAddAnother={persistExpense}
          open={expenseFormOpen}
          onOpenChange={setExpenseFormOpen}
        />
      )}

      <KeyboardShortcutsNavigation />
    </div>
  )
}
