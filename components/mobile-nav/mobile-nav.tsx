"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutDashboard, Receipt, Upload, Target, MoreHorizontal } from "lucide-react"
import { cn } from "@/lib/utils"
import { MobileMoreMenu } from "./mobile-more-menu"

interface NavItem {
  title: string
  href: string
  icon: React.ComponentType<{ className?: string }>
}

const navItems: NavItem[] = [
  { title: "Home", href: "/dashboard", icon: LayoutDashboard },
  { title: "Expenses", href: "/expenses", icon: Receipt },
  { title: "Import", href: "/import", icon: Upload },
  { title: "Budgets", href: "/budgets", icon: Target },
]

interface MobileNavProps {
  month?: string | null
}

export function MobileNav({ month }: MobileNavProps = {}) {
  const pathname = usePathname()
  const [isVisible, setIsVisible] = useState(true)
  const [lastScrollY, setLastScrollY] = useState(0)
  const [moreMenuOpen, setMoreMenuOpen] = useState(false)

  useEffect(() => {
    let ticking = false

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentScrollY = window.scrollY

          if (currentScrollY < 50) {
            setIsVisible(true)
          } else if (currentScrollY < lastScrollY - 20) {
            setIsVisible(true)
          } else if (currentScrollY > lastScrollY + 50) {
            setIsVisible(false)
          }

          setLastScrollY(currentScrollY)
          ticking = false
        })

        ticking = true
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [lastScrollY])

  const moreMenuPages = ["/settlements", "/settings", "/networth"]
  const isMoreMenuActive = moreMenuPages.some(page => pathname === page || pathname.startsWith(page + '/'))

  return (
    <>
      <nav
        className={cn(
          "fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around border-t border-border bg-card/95 px-2 py-1.5 backdrop-blur safe-area-inset-bottom md:hidden transition-transform duration-300 ease-in-out",
          isVisible ? "translate-y-0" : "translate-y-full"
        )}
      >
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/')

          return (
            <Link
              key={item.href}
              href={month ? `${item.href}?month=${month}` : item.href}
              className={cn(
                "flex min-h-[52px] min-w-[64px] flex-col items-center justify-center gap-1 rounded-lg px-2 py-1.5 transition-colors",
                isActive
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon className={cn("h-5 w-5", isActive && "text-primary")} />
              <span className={cn("text-[10px] font-medium whitespace-nowrap", isActive && "font-semibold")}>
                {item.title}
              </span>
            </Link>
          )
        })}

        <button
          onClick={() => setMoreMenuOpen(true)}
          className={cn(
            "flex min-h-[52px] min-w-[64px] flex-col items-center justify-center gap-1 rounded-lg px-2 py-1.5 transition-colors",
            isMoreMenuActive
              ? "bg-accent text-accent-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          )}
          aria-label="More menu"
          aria-expanded={moreMenuOpen}
        >
          <MoreHorizontal className={cn("h-5 w-5", isMoreMenuActive && "text-primary")} />
          <span className={cn("text-[10px] font-medium", isMoreMenuActive && "font-semibold")}>
            More
          </span>
        </button>
      </nav>

      <MobileMoreMenu
        isOpen={moreMenuOpen}
        onClose={() => setMoreMenuOpen(false)}
        month={month}
      />
    </>
  )
}
