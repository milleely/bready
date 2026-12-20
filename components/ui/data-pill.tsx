import * as React from "react"
import { type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

export interface DataPillProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: LucideIcon
  label: string
  value: string
  tone?: "neutral" | "amber" | "muted"
}

const toneStyles: Record<NonNullable<DataPillProps["tone"]>, string> = {
  neutral: "bg-muted text-foreground ring-border dark:bg-card/60 dark:text-foreground",
  amber:
    "bg-muted text-foreground ring-border dark:bg-muted dark:text-foreground dark:ring-border",
  muted:
    "bg-transparent text-muted-foreground ring-transparent dark:text-foreground",
}

export function DataPill({
  icon: Icon,
  label,
  value,
  tone = "neutral",
  className,
  ...props
}: DataPillProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-md px-2.5 py-1 text-sm ring-1 ring-inset",
        toneStyles[tone],
        className
      )}
      {...props}
    >
      {Icon && <Icon className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />}
      <span className="font-medium">{label}</span>
      <span className="tabular-nums font-semibold">{value}</span>
    </div>
  )
}
