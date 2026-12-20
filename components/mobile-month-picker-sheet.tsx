"use client"

import { useState, useEffect } from "react"
import { ChevronUp, ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"

interface MobileMonthPickerSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedMonth: string
  onMonthChange: (month: string) => void
}

const monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

export function MobileMonthPickerSheet({
  open,
  onOpenChange,
  selectedMonth,
  onMonthChange,
}: MobileMonthPickerSheetProps) {
  const [year, month] = selectedMonth.split('-').map(Number)
  const [pickerYear, setPickerYear] = useState(year)
  const today = new Date()

  useEffect(() => {
    if (open) {
      setPickerYear(year)
    }
  }, [open, year])

  const handleMonthSelect = (monthIndex: number) => {
    const newMonth = `${pickerYear}-${String(monthIndex + 1).padStart(2, '0')}`
    onMonthChange(newMonth)
  }

  const goToCurrentMonth = () => {
    const currentMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`
    onMonthChange(currentMonth)
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="bg-card">
        <DrawerHeader className="border-b border-border pb-4">
          <DrawerTitle className="text-lg font-semibold text-foreground">
            Select month
          </DrawerTitle>
        </DrawerHeader>

        <div className="space-y-6 p-4">
          <div className="flex items-center justify-center gap-4">
            <Button
              variant="outline"
              size="icon"
              className="h-12 w-12 touch-manipulation"
              onClick={() => setPickerYear(pickerYear - 1)}
              aria-label="Previous year"
            >
              <ChevronDown className="h-6 w-6" />
            </Button>
            <span className="min-w-[80px] text-center text-2xl font-semibold tabular-nums text-foreground">
              {pickerYear}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="h-12 w-12 touch-manipulation"
              onClick={() => setPickerYear(pickerYear + 1)}
              aria-label="Next year"
            >
              <ChevronUp className="h-6 w-6" />
            </Button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {monthNames.map((monthName, index) => {
              const isSelected = index === month - 1 && pickerYear === year
              const isCurrent = index === today.getMonth() && pickerYear === today.getFullYear()

              return (
                <Button
                  key={monthName}
                  variant={isSelected ? "default" : "outline"}
                  className={`h-14 text-base font-medium touch-manipulation ${
                    isCurrent && !isSelected ? "ring-2 ring-ring ring-offset-1" : ""
                  }`}
                  onClick={() => handleMonthSelect(index)}
                  aria-label={`${monthName} ${pickerYear}${isSelected ? ', currently selected' : ''}${isCurrent ? ', current month' : ''}`}
                >
                  {monthName.slice(0, 3)}
                </Button>
              )
            })}
          </div>

          <div className="border-t border-border pt-2">
            <Button
              variant="ghost"
              className="h-12 w-full font-medium touch-manipulation"
              onClick={goToCurrentMonth}
            >
              Go to current month
            </Button>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
