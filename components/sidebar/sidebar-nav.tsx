"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutDashboard, Receipt, Target, Wallet, Scale, Upload } from "lucide-react"
import { cn } from "@/lib/utils"

interface NavItem {
  title: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  kbd?: string
}

const workspaceItems: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard, kbd: "G D" },
  { title: "Expenses", href: "/expenses", icon: Receipt, kbd: "G E" },
  { title: "Import", href: "/import", icon: Upload, kbd: "G I" },
  { title: "Budgets", href: "/budgets", icon: Target, kbd: "G B" },
]

const moneyItems: NavItem[] = [
  { title: "Settlements", href: "/settlements", icon: Scale, kbd: "G S" },
  { title: "Net Worth", href: "/networth", icon: Wallet, kbd: "G N" },
]

interface SidebarNavProps {
  className?: string
  collapsed?: boolean
  month?: string | null
}

function NavLink({
  item,
  isActive,
  collapsed,
  month,
}: {
  item: NavItem
  isActive: boolean
  collapsed: boolean
  month?: string | null
}) {
  const Icon = item.icon
  return (
    <Link
      href={month ? `${item.href}?month=${month}` : item.href}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "group relative flex items-center rounded-lg text-sm font-medium transition-colors",
        isActive
          ? "bg-accent text-accent-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
        collapsed ? "h-10 w-10 justify-center" : "gap-3 px-3 py-2"
      )}
      title={collapsed ? item.title : undefined}
    >
      <Icon className={cn("h-4 w-4 flex-shrink-0", isActive && "text-primary")} />
      {!collapsed && (
        <>
          <span className="flex-1 truncate">{item.title}</span>
          {item.kbd && (
            <kbd
              className={cn(
                "hidden lg:inline-flex items-center rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wide text-muted-foreground",
                isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100"
              )}
              aria-hidden="true"
            >
              {item.kbd}
            </kbd>
          )}
        </>
      )}
    </Link>
  )
}

function NavSection({
  label,
  items,
  collapsed,
  month,
  isActive,
}: {
  label: string
  items: NavItem[]
  collapsed: boolean
  month?: string | null
  isActive: (href: string) => boolean
}) {
  return (
    <div className="space-y-1">
      {!collapsed && (
        <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </div>
      )}
      {items.map((item) => (
        <NavLink
          key={item.href}
          item={item}
          isActive={isActive(item.href)}
          collapsed={collapsed}
          month={month}
        />
      ))}
    </div>
  )
}

export function SidebarNav({ className, collapsed = false, month }: SidebarNavProps) {
  const pathname = usePathname()
  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/")

  return (
    <nav className={cn("space-y-5", className)} aria-label="Main navigation">
      <NavSection
        label="Workspace"
        items={workspaceItems}
        collapsed={collapsed}
        month={month}
        isActive={isActive}
      />
      <NavSection
        label="Money"
        items={moneyItems}
        collapsed={collapsed}
        month={month}
        isActive={isActive}
      />
    </nav>
  )
}
