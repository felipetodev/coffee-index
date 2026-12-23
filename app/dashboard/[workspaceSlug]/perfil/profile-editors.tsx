"use client"

import { CheckIcon, PlusIcon, XIcon } from "lucide-react"
import { useId, useState } from "react"

import {
  Field,
  TimeSelect,
  WordsInput,
  inputClassName,
  selectClassName,
  textareaClassName,
} from "@/app/dashboard/[workspaceSlug]/form-fields"
import type {
  CafeProfile,
  CafeProfileValues,
} from "@/app/dashboard/[workspaceSlug]/perfil/cafe-profile"
import { PlanCup } from "@/components/cafe-plan-table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  dayOptions,
  formatHours,
  nextDays,
  parseHours,
  type HourRow,
} from "@/lib/cafe-hours"
import { cafePlans, type CafePlanId } from "@/lib/cafe-plans"
import { slugify } from "@/lib/slug"
import { cn } from "@/lib/utils"

export type EditorProps = {
  draft: CafeProfile
  update: (changes: Partial<CafeProfileValues>) => void
  plans: CafePlanId[]
}

export function DescriptionEditor({ draft, update }: EditorProps) {
  return (
    <textarea
      aria-label="Descripción"
      className={cn(textareaClassName, "field-sizing-content min-h-36")}
      onChange={(event) => update({ description: event.target.value })}
      placeholder="Qué sirven, cómo es el lugar y por qué volver."
      value={draft.description}
    />
  )
}

export function HoursEditor({ draft, update }: EditorProps) {
  const parsed = parseHours(draft.hoursText)
  const [isManual, setIsManual] = useState(parsed === null)
  const [rows, setRows] = useState<HourRow[]>(() =>
    parsed && parsed.length > 0
      ? parsed
      : [{ days: "Lunes a viernes", from: "09:00", to: "19:00" }]
  )

  function change(next: HourRow[]) {
    setRows(next)
    update({ hoursText: formatHours(next) })
  }

  if (isManual) {
    return (
      <div className="grid justify-items-start gap-2">
        <textarea
          aria-label="Horarios"
          className={cn(textareaClassName, "field-sizing-content min-h-24")}
          onChange={(event) => update({ hoursText: event.target.value })}
          placeholder={"Lunes a viernes 8:00 - 19:00\nSábado 10:00 - 14:00"}
          value={draft.hoursText}
        />
        {parsed && (
          <Button
            onClick={() => {
              if (parsed.length > 0) setRows(parsed)
              else change(rows)
              setIsManual(false)
            }}
            size="sm"
            type="button"
            variant="ghost"
          >
            Elegir días y horas
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className="grid gap-3">
      {rows.map((row, index) => {
        const set = (changes: Partial<HourRow>) =>
          change(
            rows.map((item, i) =>
              i === index ? { ...item, ...changes } : item
            )
          )

        return (
          <div className="flex flex-wrap items-center gap-2" key={index}>
            <select
              aria-label="Días"
              className={cn(selectClassName, "min-w-40 flex-1")}
              onChange={(event) => set({ days: event.target.value })}
              value={row.days}
            >
              {dayOptions.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
            <span className="flex items-center gap-1.5">
              <TimeSelect
                label={`${row.days}, abre`}
                onChange={(from) => set({ from })}
                value={row.from}
              />
              <span className="text-sm text-muted-foreground">a</span>
              <TimeSelect
                label={`${row.days}, cierra`}
                onChange={(to) => set({ to })}
                value={row.to}
              />
              <Button
                aria-label={`Quitar ${row.days}`}
                className={cn("size-10", rows.length === 1 && "invisible")}
                onClick={() => change(rows.filter((_, i) => i !== index))}
                size="icon"
                type="button"
                variant="ghost"
              >
                <XIcon />
              </Button>
            </span>
          </div>
        )
      })}
      <div className="flex flex-wrap gap-1">
        <Button
          onClick={() => {
            const days = nextDays(rows)
            change([...rows, { days, from: "10:00", to: "18:00" }])
          }}
          size="sm"
          type="button"
          variant="outline"
        >
          <PlusIcon data-icon="inline-start" />
          Agregar días
        </Button>
        <Button
          onClick={() => setIsManual(true)}
          size="sm"
          type="button"
          variant="ghost"
        >
          Escribirlo a mano
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Los días que no agregues se entienden como cerrados.
      </p>
    </div>
  )
}

const communes = [
  "Barrio Italia",
  "Concepción",
  "La Reina",
  "Las Condes",
  "Maipú",
  "Ñuñoa",
  "Providencia",
  "Recoleta",
  "San Miguel",
  "Santiago Centro",
  "Valparaíso",
  "Viña del Mar",
  "Vitacura",
]

export function LocationEditor({ draft, update }: EditorProps) {
  const listId = useId()
  const addresses = draft.addresses.length > 0 ? draft.addresses : [""]

  return (
    <div className="grid gap-4">
      <div className="grid gap-1.5">
        <p className="text-sm font-medium">
          {addresses.length > 1 ? "Direcciones" : "Dirección"}
        </p>
        {addresses.map((address, index) => (
          <div className="flex gap-1" key={index}>
            <Input
              aria-label={`Dirección ${index + 1}`}
              className={inputClassName}
              onChange={(event) =>
                update({
                  addresses: addresses.map((item, i) =>
                    i === index ? event.target.value : item
                  ),
                })
              }
              placeholder="Av. Italia 1234, local 2"
              value={address}
            />
            {addresses.length > 1 && (
              <Button
                aria-label={`Quitar dirección ${index + 1}`}
                className="size-10"
                onClick={() =>
                  update({ addresses: addresses.filter((_, i) => i !== index) })
                }
                size="icon"
                type="button"
                variant="ghost"
              >
                <XIcon />
              </Button>
            )}
          </div>
        ))}
        <Button
          className="mt-1 w-fit"
          onClick={() => update({ addresses: [...addresses, ""] })}
          size="sm"
          type="button"
          variant="outline"
        >
          <PlusIcon data-icon="inline-start" />
          Agregar otra sede
        </Button>
      </div>
      <Field label="Comuna">
        <Input
          className={inputClassName}
          list={listId}
          onChange={(event) => update({ commune: event.target.value })}
          value={draft.commune}
        />
        <datalist id={listId}>
          {communes.map((commune) => (
            <option key={commune} value={commune} />
          ))}
        </datalist>
      </Field>
    </div>
  )
}

const featureGroups = [
  {
    label: "Para quedarse",
    options: ["Wifi", "Enchufes", "Laptop-friendly", "Para cowork"],
  },
  {
    label: "El lugar",
    options: ["Terraza", "Pet friendly", "Silencioso", "Grupos", "Bicicletero"],
  },
  {
    label: "La carta",
    options: ["Brunch", "Pastelería", "Té", "Takeaway"],
  },
]
const knownFeatures = featureGroups.flatMap((group) =>
  group.options.map(slugify)
)

export function FeaturesEditor({ draft, update, plans }: EditorProps) {
  const selected = draft.features.map(slugify)
  const custom = draft.features.filter(
    (feature) => !knownFeatures.includes(slugify(feature))
  )

  function toggle(label: string) {
    const slug = slugify(label)
    update({
      features: selected.includes(slug)
        ? draft.features.filter((feature) => slugify(feature) !== slug)
        : [...draft.features, label],
    })
  }

  return (
    <div className="grid gap-4">
      {featureGroups.map((group) => (
        <div className="grid gap-2" key={group.label}>
          <p className="text-sm font-medium">{group.label}</p>
          <div className="flex flex-wrap gap-2">
            {group.options.map((option) => (
              <ToggleChip
                isSelected={selected.includes(slugify(option))}
                key={option}
                label={option}
                onClick={() => toggle(option)}
              />
            ))}
          </div>
        </div>
      ))}
      <div className="grid gap-2">
        <p className="text-sm font-medium">Algo más</p>
        <WordsInput
          label="Otra característica"
          onChange={(words) =>
            update({
              features: [
                ...draft.features.filter((item) => !custom.includes(item)),
                ...words,
              ],
            })
          }
          placeholder="Ej: cafés sin lactosa"
          words={custom}
        />
      </div>
      <PlanStrip plans={plans} />
    </div>
  )
}

function ToggleChip({
  label,
  isSelected,
  onClick,
}: {
  label: string
  isSelected: boolean
  onClick: () => void
}) {
  return (
    <button
      aria-pressed={isSelected}
      className={cn(
        "flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-[background-color,color,scale] duration-150 ease-out outline-none focus-visible:ring-3 focus-visible:ring-ring/50 motion-safe:active:scale-97",
        isSelected
          ? "border-primary bg-primary text-primary-foreground"
          : "bg-background hover:bg-muted"
      )}
      onClick={onClick}
      type="button"
    >
      {isSelected && <CheckIcon className="-ml-1 size-3.5" />}
      {label}
    </button>
  )
}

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

export function TagsEditor({ draft, update }: EditorProps) {
  return (
    <WordsInput
      label="Etiqueta"
      onChange={(tags) => update({ tags })}
      placeholder="Ej: Especialidad, Barrio, Panadería"
      words={draft.tags}
    />
  )
}

export function WebsiteEditor({ draft, update }: EditorProps) {
  return (
    <div className="grid gap-4">
      <Field label="Sitio web">
        <Input
          className={inputClassName}
          inputMode="url"
          onChange={(event) => update({ website: event.target.value })}
          placeholder="tucafe.cl"
          value={draft.website}
        />
      </Field>
      <Field hint="La carta, reservas o una tienda online." label="Otro link">
        <Input
          className={inputClassName}
          inputMode="url"
          onChange={(event) => update({ otherSocial: event.target.value })}
          placeholder="tucafe.cl/carta"
          value={draft.otherSocial}
        />
      </Field>
    </div>
  )
}

export function SocialEditor({ draft, update }: EditorProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="TikTok">
        <Input
          className={inputClassName}
          onChange={(event) => update({ tiktok: event.target.value })}
          placeholder="@tu_local"
          value={draft.tiktok}
        />
      </Field>
      <Field label="X">
        <Input
          className={inputClassName}
          onChange={(event) => update({ x: event.target.value })}
          placeholder="@tu_local"
          value={draft.x}
        />
      </Field>
    </div>
  )
}

export function ContactEditor({ draft, update }: EditorProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Teléfono">
        <Input
          className={inputClassName}
          onChange={(event) => update({ contactPhone: event.target.value })}
          placeholder="+56 9 1234 5678"
          type="tel"
          value={draft.contactPhone}
        />
      </Field>
      <Field label="Email">
        <Input
          className={inputClassName}
          onChange={(event) => update({ contactEmail: event.target.value })}
          placeholder="hola@tucafe.cl"
          type="email"
          value={draft.contactEmail}
        />
      </Field>
    </div>
  )
}
