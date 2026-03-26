import React, { useState, useRef, useEffect } from 'react'
import { ChevronLeftIcon, ChevronRightIcon, CalendarIcon } from '@heroicons/react/24/outline'

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function getMonday(d) {
  const date = new Date(d)
  const day = date.getDay()
  const diff = day === 0 ? -6 : 1 - day
  date.setDate(date.getDate() + diff)
  return date
}

function toDateStr(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

function getCalendarDays(year, month) {
  const firstOfMonth = new Date(year, month, 1)
  // getDay(): 0=Sun, we want Mon=0
  let startDay = firstOfMonth.getDay() - 1
  if (startDay < 0) startDay = 6 // Sunday wraps

  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const days = []
  // leading days from previous month
  const prevMonthDays = new Date(year, month, 0).getDate()
  for (let i = startDay - 1; i >= 0; i--) {
    const d = new Date(year, month - 1, prevMonthDays - i)
    days.push({ date: d, inMonth: false })
  }
  // current month
  for (let i = 1; i <= daysInMonth; i++) {
    days.push({ date: new Date(year, month, i), inMonth: true })
  }
  // trailing days
  while (days.length % 7 !== 0) {
    const last = days[days.length - 1].date
    const d = new Date(last)
    d.setDate(d.getDate() + 1)
    days.push({ date: d, inMonth: false })
  }
  return days
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

export default function WeekCalendar({ value, onChange, disabled, defaultOpen = false, disabledWeeks = [] }) {
  const today = new Date()
  const todayMonday = getMonday(today)

  const selected = value ? new Date(value + 'T00:00:00') : null
  const initial = selected || todayMonday

  const [viewYear, setViewYear] = useState(initial.getFullYear())
  const [viewMonth, setViewMonth] = useState(initial.getMonth())
  const [open, setOpen] = useState(defaultOpen)
  const ref = useRef(null)

  // Close on outside click
  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  // When value changes externally, sync view month
  useEffect(() => {
    if (selected) {
      setViewYear(selected.getFullYear())
      setViewMonth(selected.getMonth())
    }
  }, [value])

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1) }
    else setViewMonth(m => m - 1)
  }
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1) }
    else setViewMonth(m => m + 1)
  }

  const calDays = getCalendarDays(viewYear, viewMonth)

  const handleSelect = (day) => {
    if (disabled) return
    const monday = getMonday(day.date)
    const mondayStr = toDateStr(monday)
    if (disabledWeeks.includes(mondayStr)) return
    onChange(mondayStr)
    setOpen(false)
  }

  const displayText = value
    ? (() => {
        const d = new Date(value + 'T00:00:00')
        const end = new Date(d)
        end.setDate(end.getDate() + 6)
        const fmt = (dt) => `${MONTH_NAMES[dt.getMonth()].substring(0, 3)} ${dt.getDate()}, ${dt.getFullYear()}`
        return `${fmt(d)} — ${fmt(end)}`
      })()
    : 'Select a week...'

  return (
    <div className="relative" ref={ref}>
      {/* Trigger button */}
      <button
        type="button"
        className={`input w-full text-left flex items-center justify-between ${disabled ? 'bg-gray-100 cursor-not-allowed' : 'cursor-pointer'}`}
        onClick={() => !disabled && setOpen(o => !o)}
        disabled={disabled}
      >
        <span className={value ? 'text-gray-900' : 'text-gray-400'}>{displayText}</span>
        <CalendarIcon className="h-5 w-5 text-gray-400 flex-shrink-0" />
      </button>

      {/* Dropdown calendar */}
      {open && (
        <div className="absolute z-50 mt-1 bg-white rounded-lg shadow-lg border border-gray-200 p-3 w-[320px]">
          {/* Month/Year Navigation */}
          <div className="flex items-center justify-between mb-2">
            <button type="button" onClick={prevMonth} className="p-1 rounded hover:bg-gray-100">
              <ChevronLeftIcon className="h-5 w-5 text-gray-600" />
            </button>
            <span className="text-sm font-semibold text-gray-800">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </span>
            <button type="button" onClick={nextMonth} className="p-1 rounded hover:bg-gray-100">
              <ChevronRightIcon className="h-5 w-5 text-gray-600" />
            </button>
          </div>

          {/* Day headers */}
          <div className="grid grid-cols-7 mb-1">
            {DAY_LABELS.map(d => (
              <div key={d} className="text-center text-xs font-medium text-gray-500 py-1">{d}</div>
            ))}
          </div>

          {/* Day cells */}
          <div className="grid grid-cols-7">
            {calDays.map((day, i) => {
              const isMonday = day.date.getDay() === 1
              const isSelected = selected && isMonday && isSameDay(getMonday(day.date), selected)
              const isToday = isSameDay(day.date, today)
              const isTodayWeek = isSameDay(getMonday(day.date), todayMonday)

              // Determine which week row this belongs to for highlighting the selected week
              const weekMonday = getMonday(day.date)
              const isInSelectedWeek = selected && isSameDay(weekMonday, selected)
              const isWeekDisabled = disabledWeeks.includes(toDateStr(weekMonday))

              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleSelect(day)}
                  className={`
                    text-center text-sm py-1.5 rounded-sm transition-colors
                    ${!day.inMonth ? 'text-gray-300' : 'text-gray-700'}
                    ${isWeekDisabled ? 'bg-gray-200 text-gray-400 line-through cursor-not-allowed' : ''}
                    ${isInSelectedWeek && !isWeekDisabled ? 'bg-primary-100' : ''}
                    ${isSelected && !isWeekDisabled ? 'bg-primary-600 text-white font-bold' : ''}
                    ${isToday && !isSelected && !isWeekDisabled ? 'font-bold text-primary-600 ring-1 ring-primary-400 rounded' : ''}
                    ${!isInSelectedWeek && isTodayWeek && !isSelected && !isWeekDisabled ? 'bg-primary-50' : ''}
                    ${!disabled && !isWeekDisabled ? 'hover:bg-primary-200 cursor-pointer' : ''}
                    ${disabled ? 'cursor-not-allowed' : ''}
                  `}
                >
                  {day.date.getDate()}
                </button>
              )
            })}
          </div>

          {/* Today button */}
          <div className="mt-2 pt-2 border-t border-gray-100 flex justify-between items-center">
            <button
              type="button"
              className="text-xs text-primary-600 hover:text-primary-800 font-medium"
              onClick={() => {
                setViewYear(today.getFullYear())
                setViewMonth(today.getMonth())
                onChange(toDateStr(todayMonday))
                setOpen(false)
              }}
            >
              This Week
            </button>
            <span className="text-xs text-gray-400">Click any day to select its week</span>
          </div>
        </div>
      )}
    </div>
  )
}
