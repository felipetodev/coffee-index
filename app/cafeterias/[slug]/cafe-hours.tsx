"use client"

import { ChevronDownIcon } from "lucide-react"
import { useEffect, useState } from "react"

import {
  chileTime,
  dayNames,
  formatRanges,
  getStatus,
  type Week,
} from "@/lib/cafe-schedule"
import { cn } from "@/lib/utils"

/** Starts with the server's time so the first paint matches, then follows. */
export function useNow(serverNow: string) {
  const [now, setNow] = useState(() => new Date(serverNow))

  useEffect(() => {
    const update = () => setNow(new Date())
    const first = setTimeout(update)
    const timer = setInterval(update, 20_000)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [])

  return now
}

/** Whether it's open, and the week on demand. */
export function CafeHours({
  week,
  hoursText,
  now,
}: {
  /** Null when the text can't be read ("Preguntar en instagram"). */
  week: Week | null
  hoursText?: string | null
  now: Date
}) {
  const [isOpen, setIsOpen] = useState(false)

  if (!week) {
    const lines = (hoursText?.trim() || "Horario por confirmar").split(/\r?\n/)
    return (
      <div className="flex flex-col gap-1 text-2xl leading-snug font-medium tracking-tight text-muted-foreground">
        {lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
    )
  }

  const status = getStatus(week, now)
  const today = chileTime(now).day

  return (
    <div>
      <button
        aria-expanded={isOpen}
        className="group flex w-full items-start justify-between gap-4 rounded-lg text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        onClick={() => setIsOpen(!isOpen)}
        type="button"
      >
        <span className="text-2xl leading-tight font-medium tracking-tight sm:text-4xl">
          <span
            className={cn(
              "block",
              status.tone === "open" &&
                "text-emerald-700 dark:text-emerald-400",
              status.tone === "closing" && "text-amber-700 dark:text-amber-400"
            )}
          >
            {status.label}
          </span>
          <span className="block text-muted-foreground tabular-nums">
            {status.detail}
          </span>
        </span>
        <span className="mt-1 flex shrink-0 items-center gap-1 text-sm font-medium text-muted-foreground group-hover:text-foreground">
          Horario
          <ChevronDownIcon
            className={cn(
              "size-4 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
              isOpen && "rotate-180"
            )}
          />
        </span>
      </button>
      <div
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
          isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        )}
        inert={!isOpen}
      >
        <ul className="overflow-hidden">
          {week.map((ranges, day) => (
            <li
              aria-current={day === today ? "date" : undefined}
              className={cn(
                "flex justify-between gap-4 py-1.5 tabular-nums first:pt-5",
                day === today ? "font-medium" : "text-muted-foreground"
              )}
              key={dayNames[day]}
            >
              <span className="capitalize">{dayNames[day]}</span>
              <span>{formatRanges(ranges)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
