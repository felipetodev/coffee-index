import { PlanCup } from "@/components/cafe-plan-table"
import { cafePlans, type CafePlanId } from "@/lib/cafe-plans"
import { cn } from "@/lib/utils"

/** Which plans on the home page list this cafe. */
export function PlanStrip({ plans }: { plans: CafePlanId[] }) {
  return (
    <div className="rounded-xl bg-muted/60 p-3">
      <p aria-live="polite" className="text-sm font-medium">
        {plans.length === 0
          ? "Aún no apareces en ningún plan de la portada"
          : `Apareces en ${plans.length} ${plans.length === 1 ? "plan" : "planes"} de la portada`}
      </p>
      <ul className="mt-2 grid grid-cols-4 gap-x-1 gap-y-2">
        {cafePlans.map((plan) => {
          const isOn = plans.includes(plan.id)
          return (
            <li
              className={cn(
                "flex min-w-0 flex-col items-center gap-0.5 text-center text-[0.6875rem] leading-tight transition-opacity duration-200 ease-out",
                isOn ? "font-medium" : "text-muted-foreground opacity-45"
              )}
              key={plan.id}
            >
              <span className="block w-9">
                <PlanCup isDimmed={!isOn} plan={plan} />
              </span>
              {plan.label}
              <span className="sr-only">{isOn ? ": sí" : ": no"}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
