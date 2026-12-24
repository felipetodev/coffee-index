import { CoffeeIcon } from "lucide-react"
import Link from "next/link"
import type { RefObject } from "react"

import { AuthControls } from "@/components/auth-controls"
import { Button } from "@/components/ui/button"
import type { CafeCatalogState } from "@/hooks/use-cafe-catalog"
import {
  cafePlans,
  getCafePlan,
  type CafePlan,
  type CafePlanId,
} from "@/lib/cafe-plans"
import { formatCafeCount } from "@/lib/cafe-search"
import { cn } from "@/lib/utils"

const TABLE = "#3A2318"

/** `handle` is the angle in degrees, so the cups look casually placed. */
const cups: Record<CafePlanId, { saucer: string; handle: number }> = {
  trabajar: { saucer: "#F0C766", handle: 35 },
  brunch: { saucer: "#33424E", handle: -40 },
  dulce: { saucer: "#F3E9DC", handle: 145 },
  tranquilo: { saucer: "#E9B9A0", handle: 20 },
  juntarse: { saucer: "#F2CFC4", handle: -145 },
  afuera: { saucer: "#4F7A6B", handle: 40 },
  perro: { saucer: "#D9C3A0", handle: -30 },
  tostadores: { saucer: "#C9683F", handle: 150 },
}

const beans = [
  "top-[24%] left-[5%] rotate-12",
  "top-[31%] left-[7.5%] -rotate-45",
  "top-[18%] right-[13%] rotate-45",
  "top-[36%] right-[6%] -rotate-12",
  "bottom-[7%] left-[15%] rotate-90 max-lg:hidden",
  "right-[17%] bottom-[9%] rotate-30 max-lg:hidden",
]

/**
 * Catalog header: a coffee table seen from above where every cup is a plan.
 * The table takes the color of the selected plan.
 */
export function CafePlanTable({
  catalog,
  canAddLocal,
  cupsRef,
}: {
  catalog: CafeCatalogState
  canAddLocal: boolean
  cupsRef: RefObject<HTMLDivElement | null>
}) {
  const { filters, count, update } = catalog
  const selected = filters.plans[0]

  return (
    // The table is dark in both themes; `dark` adjusts the tokens on top of it.
    <header
      className="dark relative isolate overflow-hidden text-white transition-[background-color] duration-300 ease-out"
      style={{
        backgroundColor: selected ? getCafePlan(selected).color : TABLE,
      }}
    >
      <TableLight />
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 pt-5 sm:px-6 lg:px-8">
        <p className="flex items-center gap-2 text-sm font-medium text-white/80">
          <CoffeeIcon />
          The Coffee Index
        </p>
        <div className="flex shrink-0 items-center gap-2">
          {canAddLocal && (
            <Button
              className="h-10 rounded-full px-4"
              nativeButton={false}
              render={<Link href="/anade-tu-local" />}
              size="sm"
              variant="ghost"
            >
              Añade tu local
            </Button>
          )}
          <AuthControls />
        </div>
      </div>

      <h1 className="px-4 pt-4 text-center text-[2rem] leading-tight font-medium tracking-tighter text-balance sm:text-5xl">
        ¿Qué plan tienes hoy?
      </h1>

      <div className="mx-auto max-w-5xl px-4 pt-5 pb-13">
        <div
          aria-label="Planes"
          className="grid grid-cols-4 gap-x-1 gap-y-3 lg:grid-cols-8"
          ref={cupsRef}
          role="group"
        >
          {cafePlans.map((plan, index) => {
            const isSelected = selected === plan.id
            const total = count({ plans: [plan.id] })

            return (
              <PlanButton
                index={index}
                isDimmed={!isSelected && (Boolean(selected) || total === 0)}
                isSelected={isSelected}
                key={plan.id}
                onClick={() => update({ plans: isSelected ? [] : [plan.id] })}
                plan={plan}
                total={total}
              />
            )
          })}
        </div>
      </div>
    </header>
  )
}

/** Window light and loose beans on the table. Decorative and static. */
function TableLight() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10"
    >
      <div className="absolute inset-0 bg-[radial-gradient(90%_120%_at_20%_0%,rgb(255_236_205/0.2),transparent_60%),radial-gradient(80%_100%_at_100%_100%,rgb(0_0_0/0.4),transparent_65%)]" />
      <div className="absolute -top-1/2 left-[12%] flex h-[200%] rotate-[24deg] gap-6 blur-md">
        <span className="w-24 bg-white/6" />
        <span className="w-24 bg-white/6" />
        <span className="w-10 bg-white/4" />
      </div>
      {beans.map((position) => (
        <svg
          className={cn("absolute w-7 max-sm:hidden", position)}
          key={position}
          viewBox="-18 -14 38 34"
        >
          <ellipse cx="3" cy="5" fill="#000" opacity="0.25" rx="15" ry="11" />
          <ellipse fill="#24120A" rx="15" ry="11" />
          <path
            d="M-14 0C-6-6 5 6 14 0"
            fill="none"
            stroke="#0F0704"
            strokeWidth="2.5"
          />
        </svg>
      ))}
    </div>
  )
}

/** Just the drawing, at whatever size its container has. */
export function PlanCup({
  plan,
  isSelected = false,
  isDimmed = false,
}: {
  plan: CafePlan
  isSelected?: boolean
  isDimmed?: boolean
}) {
  const { saucer, handle } = cups[plan.id]

  return (
    <svg aria-hidden="true" className="w-full" viewBox="-90 -88 180 184">
      <circle cx="5" cy="9" fill="#000" opacity="0.28" r="80" />
      <circle fill={saucer} r="79" />
      <circle
        fill="none"
        r="69"
        stroke="#000"
        strokeOpacity="0.1"
        strokeWidth="1.5"
      />
      <g className="transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-safe:group-hover/cup:rotate-12">
        <g transform={`rotate(${handle})`}>
          <circle cx="3" cy="6" fill="#000" opacity="0.18" r="55" />
          <rect fill="#FFFCF6" height="16" rx="8" width="32" x="45" y="-8" />
        </g>
        <circle fill="#FFFCF6" r="54" />
        <circle fill="#000" opacity="0.12" r="49" />
      </g>
      <circle fill="#5E3216" r="47" />
      <circle fill="#8A5128" r="43" />
      <circle fill="#A3642F" r="35" />
      {isSelected && (
        <circle
          className="motion-safe:animate-cup-ripple motion-reduce:hidden"
          fill="none"
          r="45"
          stroke="#F6E7CF"
          strokeWidth="4"
        />
      )}
      <plan.icon
        color="#F9EBD3"
        fill="#F9EBD3"
        fillOpacity={0.28}
        height={46}
        strokeWidth={2.1}
        width={46}
        x={-23}
        y={-23}
      />
      {/* Shade instead of transparency, so the cup stays solid. */}
      <circle
        className={cn(
          "transition-opacity duration-250 ease-out",
          isDimmed ? "opacity-45 group-hover/cup:opacity-10" : "opacity-0"
        )}
        fill="#000"
        r="79"
      />
    </svg>
  )
}

function PlanButton({
  plan,
  index,
  total,
  isSelected,
  isDimmed,
  onClick,
}: {
  plan: CafePlan
  index: number
  total: number
  isSelected: boolean
  isDimmed: boolean
  onClick: () => void
}) {
  return (
    <button
      aria-label={`${plan.label}, ${formatCafeCount(total)}`}
      aria-pressed={isSelected}
      className="group/cup flex w-full min-w-0 flex-col items-center rounded-2xl pb-1 text-white fill-mode-both outline-none focus-visible:ring-3 focus-visible:ring-white/70 disabled:pointer-events-none motion-safe:animate-in motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.23,1,0.32,1)] motion-safe:fade-in motion-safe:slide-in-from-bottom-3"
      disabled={total === 0 && !isSelected}
      onClick={onClick}
      style={{ animationDelay: `${index * 25}ms` }}
      type="button"
    >
      <span
        className={cn(
          "block w-17 transition-[scale] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] motion-safe:group-active/cup:scale-95 lg:w-25",
          isSelected && "motion-safe:scale-108",
          isDimmed && "motion-safe:scale-94"
        )}
      >
        <PlanCup isDimmed={isDimmed} isSelected={isSelected} plan={plan} />
      </span>
      <span
        className={cn(
          "mt-1 text-[0.8125rem] leading-tight font-medium whitespace-nowrap transition-opacity duration-200 ease-out max-sm:tracking-tight sm:text-sm",
          isDimmed && "opacity-70 group-hover/cup:opacity-100"
        )}
      >
        {plan.label}
      </span>
      <span
        className={cn(
          "text-sm text-white/75 tabular-nums transition-opacity duration-200 ease-out max-sm:hidden",
          isDimmed && "opacity-70"
        )}
      >
        {formatCafeCount(total)}
      </span>
    </button>
  )
}
