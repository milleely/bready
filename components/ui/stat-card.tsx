import * as React from "react"
import { type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { TrendBadge, type TrendDirection } from "@/components/ui/trend-badge"

export interface StatCardProps extends React.HTMLAttributes<HTMLDivElement> {
  label: string
  value: string
  trend?: {
    direction: TrendDirection
    delta: string
    period?: string
    invertSemantics?: boolean
  }
  icon?: LucideIcon
  tone?: "neutral" | "amber" | "success" | "warning"
  hint?: string
}

const toneRing: Record<NonNullable<StatCardProps["tone"]>, string> = {
  neutral: "border-border",
  amber: "border-border",
  success: "border-border",
  warning: "border-border",
}

const toneIcon: Record<NonNullable<StatCardProps["tone"]>, string> = {
  neutral: "text-muted-foreground",
  amber: "text-primary",
  success: "text-emerald-600 dark:text-emerald-400",
  warning: "text-amber-700 dark:text-amber-500",
}

export function StatCard({
  label,
  value,
  trend,
  icon: Icon,
  tone = "neutral",
  hint,
  className,
  ...props
}: StatCardProps) {
  return (
    <div
      className={cn(
        "group flex flex-col gap-2 rounded-xl border bg-card p-4 elevation-rest",
        toneRing[tone],
        className
      )}
      {...props}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          {label}
        </span>
        {Icon && <Icon className={cn("h-4 w-4", toneIcon[tone])} aria-hidden="true" />}
      </div>
      <div className="text-2xl font-semibold tabular-nums tracking-tight text-foreground sm:text-[1.75rem]">
        {value}
      </div>
      {hint && (
        <p className="text-xs text-muted-foreground">{hint}</p>
      )}
      {trend && (
        <TrendBadge
          direction={trend.direction}
          delta={trend.delta}
          period={trend.period}
          invertSemantics={trend.invertSemantics}
          size="sm"
        />
      )}
    </div>
  )
}
