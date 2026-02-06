import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export type CalendarProps = {
  mode?: "single"
  selected?: Date
  onSelect?: (date: Date | undefined) => void
  className?: string
  disabled?: (date: Date) => boolean
}

export function Calendar({
  mode = "single",
  selected,
  onSelect,
  className,
  disabled,
  ...props
}: CalendarProps) {
  const [currentMonth, setCurrentMonth] = React.useState(() => selected || new Date())

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear()
    const month = date.getMonth()
    const days = new Date(year, month + 1, 0).getDate()
    return Array.from({ length: days }, (_, i) => new Date(year, month, i + 1))
  }

  const getFirstDayOfMonth = (date: Date) => {
    const day = new Date(date.getFullYear(), date.getMonth(), 1).getDay()
    // Adjust for Monday start (0 = Sunday, 1 = Monday, ...)
    // Standard JS: 0=Sun, 1=Mon. We want Mon=0, Sun=6? 
    // Usually calendar starts on Sunday or Monday. Let's stick to standard grid (Sun-Sat) or Mon-Sun.
    // Let's do Monday start for RU locale usually, but let's stick to standard 0=Sun for simplicity unless locale demands.
    return day
  }

  const prevMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))
  }

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))
  }

  const isSelected = (date: Date) => {
    return selected && date.toDateString() === selected.toDateString()
  }

  const isToday = (date: Date) => {
    return date.toDateString() === new Date().toDateString()
  }

  const handleSelect = (date: Date) => {
    if (disabled && disabled(date)) return
    onSelect?.(date)
  }

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ]

  const daysOfWeek = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]

  const days = getDaysInMonth(currentMonth)
  const firstDay = getFirstDayOfMonth(currentMonth) // 0 = Sunday

  return (
    <div className={cn("p-3", className)} {...props}>
      <div className="flex items-center justify-between space-x-4 pb-4">
        <span className="text-sm font-medium">
          {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
        </span>
        <div className="flex items-center space-x-1">
          <Button variant="outline" size="icon" className="h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100" onClick={prevMonth}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" className="h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100" onClick={nextMonth}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs mb-2">
        {daysOfWeek.map((day) => (
          <div key={day} className="text-muted-foreground font-medium w-8">
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: firstDay }).map((_, i) => (
          <div key={`empty-${i}`} className="w-8 h-8" />
        ))}
        {days.map((date) => {
          const isSelectedDay = isSelected(date)
          const isTodayDay = isToday(date)
          const isDisabled = disabled ? disabled(date) : false

          return (
            <button
              key={date.toISOString()}
              onClick={() => handleSelect(date)}
              disabled={isDisabled}
              className={cn(
                "h-8 w-8 p-0 font-normal text-sm rounded-[var(--radius-md)] flex items-center justify-center transition-colors",
                isSelectedDay
                  ? "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground"
                  : "hover:bg-accent hover:text-accent-foreground",
                isTodayDay && !isSelectedDay && "bg-accent text-accent-foreground",
                isDisabled && "text-muted-foreground opacity-50 cursor-not-allowed"
              )}
            >
              {date.getDate()}
            </button>
          )
        })}
      </div>
    </div>
  )
}
