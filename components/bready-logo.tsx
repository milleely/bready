"use client"

import { cn } from "@/lib/utils"

interface BreadyLogoProps {
  size?: number
  className?: string
  animate?: boolean
}

export function BreadyLogo({ size = 48, className, animate = false }: BreadyLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn(animate && "transition-transform duration-200", className)}
      aria-label="Bready logo"
    >
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <path
        d="M9 20.5c2.2-5.4 4.4-8.2 7-8.2s4.8 2.8 7 8.2"
        stroke="currentColor"
        className="text-primary-foreground"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="16" cy="12.5" r="1.6" className="fill-primary-foreground" />
    </svg>
  )
}
