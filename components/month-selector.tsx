"use client"

import { useState } from "react"
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, ChevronUp, ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

interface MonthSelectorProps {
  selectedMonth: string
  onMonthChange: (month: string) => void
}

export function MonthSelector({ selectedMonth, onMonthChange }: MonthSelectorProps) {
  const [calendarOpen, setCalendarOpen] = useState(false)

  const [year, month] = selectedMonth.split('-').map(Number)
  const [pickerYear, setPickerYear] = useState(year)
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

  const handleMonthSelect = (monthIndex: number, yearValue: number) => {
    const newMonth = `${yearValue}-${String(monthIndex + 1).padStart(2, '0')}`
    onMonthChange(newMonth)
    setCalendarOpen(false)
  }

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]

  const today = new Date()

  return (
    <div className="flex items-center gap-0.5 rounded-lg border border-border bg-card px-1 py-0.5">
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        onClick={goToPrevMonth}
        aria-label="Previous month"
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>

      <Popover open={calendarOpen} onOpenChange={(open) => {
        setCalendarOpen(open)
        if (open) {
          setPickerYear(year)
        }
      }}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            className="h-8 min-w-[148px] gap-2 px-2 font-medium"
            aria-label="Open calendar"
          >
            <CalendarIcon className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm tabular-nums">{displayMonth}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80 p-4" align="center">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-foreground">Year</span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setPickerYear(pickerYear - 1)}
                  aria-label="Previous year"
                >
                  <ChevronDown className="h-4 w-4" />
                </Button>
                <span className="min-w-[60px] text-center text-lg font-semibold tabular-nums text-foreground">
                  {pickerYear}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setPickerYear(pickerYear + 1)}
                  aria-label="Next year"
                >
                  <ChevronUp className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div>
              <span className="text-sm font-semibold text-foreground">Month</span>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {monthNames.map((monthName, index) => {
                  const isSelected = index === month - 1 && pickerYear === year
                  const isCurrent = index === today.getMonth() && pickerYear === today.getFullYear()

                  return (
                    <Button
                      key={monthName}
                      variant={isSelected ? "default" : "outline"}
                      size="sm"
                      className={isCurrent && !isSelected ? "ring-2 ring-ring" : undefined}
                      onClick={() => handleMonthSelect(index, pickerYear)}
                    >
                      {monthName.slice(0, 3)}
                    </Button>
                  )
                })}
              </div>
            </div>

            <div className="flex justify-between border-t border-border pt-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  const now = new Date()
                  handleMonthSelect(now.getMonth(), now.getFullYear())
                }}
              >
                Current month
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>

      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        onClick={goToNextMonth}
        aria-label="Next month"
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  )
}
