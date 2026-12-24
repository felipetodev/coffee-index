"use client"

import { Select } from "@base-ui/react/select"
import {
  CheckIcon,
  ChevronDownIcon,
  CoffeeIcon,
  MapPinIcon,
  SearchIcon,
  XIcon,
} from "lucide-react"
import { useEffect, useState, type RefObject } from "react"

import { PlanCup } from "@/components/cafe-plan-table"
import type { CafeCatalogState } from "@/hooks/use-cafe-catalog"
import { cafePlans, getCafePlan, type CafePlanId } from "@/lib/cafe-plans"
import { cn } from "@/lib/utils"

const NEARBY = "nearby"
const ALL = "all"

/** Bottom edge of the bar, in pixels, once it sticks to the top. */
const BAR_BOTTOM = 68

const triggerClassName =
  "flex h-11 shrink-0 items-center gap-2 rounded-full text-sm font-medium outline-none transition-[background-color] duration-150 ease-out hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:bg-muted"

/**
 * Search and commune. The chosen plan always shows here too; without one, the
 * plan select joins once the cups are out of sight. It only takes room from the
 * search input, so the commune select never moves.
 */
export function CafeFilterBar({
  catalog,
  cupsRef,
}: {
  catalog: CafeCatalogState
  cupsRef: RefObject<HTMLDivElement | null>
}) {
  const areCupsPast = useIsPast(cupsRef, BAR_BOTTOM)
  const { filters, zones, isNearby, isLocating, count, update } = catalog
  const plan = filters.plans[0]
  const zone = filters.zones[0]
  const hasPlanSelect = Boolean(plan) || areCupsPast

  return (
    <div className="flex h-14 w-full items-center rounded-full bg-background p-1.5 shadow-[0_1px_2px_rgb(0_0_0/0.1),0_10px_28px_-8px_rgb(0_0_0/0.35)] ring-1 ring-foreground/10 focus-within:ring-foreground/25 dark:bg-popover">
      <SearchInput
        catalog={catalog}
        placeholder={hasPlanSelect ? "Buscar" : "Nombre o antojo"}
      />
      {hasPlanSelect && (
        <OptionSelect
          className={cn(
            triggerClassName,
            "pr-3 pl-1.5 motion-safe:animate-in motion-safe:duration-200 motion-safe:fade-in max-sm:w-11 max-sm:justify-center max-sm:px-0"
          )}
          label="Plan"
          onChange={(value) =>
            update({ plans: value === ALL ? [] : [value as CafePlanId] })
          }
          options={[
            { value: ALL, label: "Cualquier plan" },
            ...cafePlans.map((option) => ({
              value: option.id,
              label: option.label,
              total: count({ plans: [option.id] }),
            })),
          ]}
          value={plan ?? ALL}
        >
          {plan ? (
            <span className="block w-8">
              <PlanCup plan={getCafePlan(plan)} />
            </span>
          ) : (
            <CoffeeIcon className="size-4.5 sm:ml-2" />
          )}
          <span className="max-sm:sr-only">
            {plan ? getCafePlan(plan).label : "Plan"}
          </span>
          <ChevronDownIcon className="size-4 opacity-60 max-sm:hidden" />
        </OptionSelect>
      )}
      <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-border" />
      <OptionSelect
        className={cn(triggerClassName, "w-36 px-3 sm:w-44")}
        label="Comuna"
        onChange={(value) => {
          if (value === NEARBY) catalog.locate()
          else catalog.chooseZone(value === ALL ? null : value)
        }}
        options={[
          { value: NEARBY, label: "Cerca de mí" },
          { value: ALL, label: "Todo Chile", total: count({ zones: [] }) },
          ...zones.map((option) => ({
            value: option,
            label: option,
            total: count({ zones: [option] }),
          })),
        ]}
        value={isNearby ? NEARBY : (zone ?? ALL)}
      >
        <MapPinIcon className="size-4 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate text-left">
          {isLocating
            ? "Buscando…"
            : isNearby
              ? "Cerca de mí"
              : (zone ?? "Todo Chile")}
        </span>
        <ChevronDownIcon className="size-4 shrink-0 opacity-60" />
      </OptionSelect>
    </div>
  )
}

function SearchInput({
  catalog,
  placeholder,
}: {
  catalog: CafeCatalogState
  placeholder: string
}) {
  const { query } = catalog.filters

  return (
    <label className="flex h-11 min-w-0 flex-1 cursor-text items-center gap-2.5 rounded-full pr-4 pl-3.5">
      <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
      <span className="sr-only">Buscar por nombre, comuna o antojo</span>
      <input
        className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-sm"
        onChange={(event) => catalog.update({ query: event.target.value })}
        placeholder={placeholder}
        value={query}
      />
      {query && (
        <button
          aria-label="Borrar búsqueda"
          className="-mr-3 grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          onClick={() => catalog.update({ query: "" })}
          type="button"
        >
          <XIcon className="size-4" />
        </button>
      )}
    </label>
  )
}

function OptionSelect({
  label,
  options,
  value,
  onChange,
  className,
  children,
}: {
  label: string
  options: { value: string; label: string; total?: number }[]
  value: string
  onChange: (value: string) => void
  className: string
  children: React.ReactNode
}) {
  return (
    <Select.Root
      modal={false}
      onValueChange={(next) => {
        if (next) onChange(next)
      }}
      value={value}
    >
      <Select.Trigger aria-label={label} className={className}>
        {children}
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner
          align="start"
          alignItemWithTrigger={false}
          className="z-50 outline-none"
          sideOffset={8}
        >
          <Select.Popup className="max-h-(--available-height) min-w-[max(15rem,var(--anchor-width))] origin-(--transform-origin) overflow-y-auto overscroll-contain rounded-2xl bg-popover p-1.5 text-popover-foreground shadow-lg ring-1 ring-foreground/10 transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] outline-none data-ending-style:opacity-0 data-starting-style:opacity-0 motion-safe:data-ending-style:scale-97 motion-safe:data-starting-style:scale-97">
            <Select.List>
              {options.map((option) => (
                <Select.Item
                  className="flex h-10 cursor-pointer items-center gap-2 rounded-xl px-3 text-sm outline-none select-none data-highlighted:bg-muted data-disabled:cursor-default data-disabled:opacity-40"
                  disabled={option.total === 0 && option.value !== value}
                  key={option.value}
                  value={option.value}
                >
                  <Select.ItemText className="flex-1">
                    {option.label}
                  </Select.ItemText>
                  <Select.ItemIndicator>
                    <CheckIcon className="size-4" />
                  </Select.ItemIndicator>
                  {option.total != null && (
                    <span className="min-w-5 text-right text-muted-foreground tabular-nums">
                      {option.total}
                    </span>
                  )}
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  )
}

/** `true` once the element has scrolled above `offset` pixels from the top. */
function useIsPast(ref: RefObject<HTMLElement | null>, offset: number) {
  const [isPast, setIsPast] = useState(false)

  useEffect(() => {
    if (!ref.current) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsPast(!entry.isIntersecting && entry.boundingClientRect.top < 0)
      },
      { rootMargin: `-${offset}px 0px 0px` }
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [ref, offset])

  return isPast
}
