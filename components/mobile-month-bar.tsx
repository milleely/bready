"use client"

import { useState } from "react"
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { MobileMonthPickerSheet } from "@/components/mobile-month-picker-sheet"

interface MobileMonthBarProps {
  selectedMonth: string
  onMonthChange: (month: string) => void
}

export function MobileMonthBar({ selectedMonth, onMonthChange }: MobileMonthBarProps) {
  const [sheetOpen, setSheetOpen] = useState(false)

  const [year, month] = selectedMonth.split('-').map(Number)
  const date = new Date(year, month - 1)

  const displayMonth = date.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric'
  })

  const goToPrevMonth = () => {
    const newDate = new Date(year, month - 2)
    const newMonth = `${newDate.getFullYear()}-${String(newDate.getMonth() + 1).padStart(2, '0')}`
    onMonthChange(newMonth)
  }

  const goToNextMonth = () => {
    const newDate = new Date(year, month)
    const newMonth = `${newDate.getFullYear()}-${String(newDate.getMonth() + 1).padStart(2, '0')}`
    onMonthChange(newMonth)
  }

  return (
    <>
      <nav
        role="navigation"
        aria-label="Month navigation"
        className="mb-1 flex items-center justify-between rounded-lg border border-border bg-muted/60 px-1 py-0.5"
      >
        <Button
          variant="ghost"
          size="icon"
          className="h-11 w-11 touch-manipulation"
          onClick={goToPrevMonth}
          aria-label="Go to previous month"
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>

        <button
          onClick={() => setSheetOpen(true)}
          className="flex items-center gap-2 rounded-md px-3 py-2 transition-colors hover:bg-background touch-manipulation"
          aria-label={`Current month: ${displayMonth}. Tap to open month picker`}
        >
          <CalendarIcon className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-semibold tabular-nums text-foreground">
            {displayMonth}
          </span>
        </button>

        <Button
          variant="ghost"
          size="icon"
          className="h-11 w-11 touch-manipulation"
          onClick={goToNextMonth}
          aria-label="Go to next month"
        >
          <ChevronRight className="h-5 w-5" />
        </Button>
      </nav>

      <MobileMonthPickerSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        selectedMonth={selectedMonth}
        onMonthChange={(month) => {
          onMonthChange(month)
          setSheetOpen(false)
        }}
      />
    </>
  )
}
