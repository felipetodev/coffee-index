"use client"

import { Switch } from "@base-ui/react/switch"

import { getHoursText, type DayRow } from "@/app/anade-tu-local/cafe-draft"
import { bigInput, TextButton } from "@/app/anade-tu-local/fields"
import type { DraftFieldProps } from "@/app/anade-tu-local/use-cafe-draft"
import { TimeSelect } from "@/app/dashboard/[workspaceSlug]/form-fields"
import { cn } from "@/lib/utils"

export function HoursPicker({ draft, update }: DraftFieldProps) {
  if (draft.hoursText !== null) {
    return (
      <div className="grid justify-items-start gap-2">
        <textarea
          aria-label="Horario"
          className={cn(bigInput, "field-sizing-content h-auto min-h-32 py-3")}
          onChange={(event) =>
            update({ hoursText: event.target.value, hasHours: true })
          }
          value={draft.hoursText}
        />
        <TextButton onClick={() => update({ hoursText: null })}>
          Volver a elegir las horas
        </TextButton>
      </div>
    )
  }

  function set(index: number, changes: Partial<DayRow>) {
    update({
      hasHours: true,
      days: draft.days.map((row, i) =>
        i === index ? { ...row, ...changes } : row
      ),
    })
  }

  return (
    <div className="grid justify-items-start gap-3">
      <ul className="w-full divide-y rounded-2xl border">
        {draft.days.map((row, index) => (
          <li
            className="flex min-h-16 flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3"
            key={row.days}
          >
            <label className="flex flex-1 items-center gap-3 text-base font-medium whitespace-nowrap">
              <Switch.Root
                checked={row.isOpen}
                className="flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full bg-foreground/20 p-0.5 transition-[background-color] duration-150 ease-out outline-none focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:bg-emerald-600"
                onCheckedChange={(isOpen) => set(index, { isOpen })}
              >
                <Switch.Thumb className="size-6 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] data-checked:translate-x-5" />
              </Switch.Root>
              {row.days}
            </label>
            {row.isOpen ? (
              <span className="flex items-center gap-1.5">
                <TimeSelect
                  label={`${row.days}, abre`}
                  onChange={(from) => set(index, { from })}
                  value={row.from}
                />
                <span className="text-sm text-muted-foreground">a</span>
                <TimeSelect
                  label={`${row.days}, cierra`}
                  onChange={(to) => set(index, { to })}
                  value={row.to}
                />
              </span>
            ) : (
              <span className="flex h-10 items-center text-muted-foreground">
                Cerrado
              </span>
            )}
          </li>
        ))}
      </ul>
      <TextButton
        onClick={() =>
          update({ hoursText: getHoursText(draft), hasHours: true })
        }
      >
        Un día tiene otro horario
      </TextButton>
    </div>
  )
}
