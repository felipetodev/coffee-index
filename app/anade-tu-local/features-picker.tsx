"use client"

import { CheckIcon, XIcon } from "lucide-react"
import { useState, type MouseEvent } from "react"

import type { Draft } from "@/app/anade-tu-local/cafe-draft"
import { bigInput } from "@/app/anade-tu-local/fields"
import type { DraftFieldProps } from "@/app/anade-tu-local/use-cafe-draft"
import { PlanStrip } from "@/components/plan-strip"
import type { CafePlanId } from "@/lib/cafe-plans"
import { toSearchEntry } from "@/lib/cafe-search"
import { slugify } from "@/lib/slug"
import { cn } from "@/lib/utils"

// What cafes already write the most. Only a head start: anything else counts.
const suggestions = [
  "Wifi",
  "Enchufes",
  "Silencioso",
  "Grupos",
  "Terraza",
  "Pet friendly",
  "Brunch",
  "Pastelería",
  "Panadería",
  "Vegano",
  "Sin gluten",
  "Matcha",
  "Tostaduría",
  "Para llevar",
]

/** The plans the home page would list it in, by the catalog's own rules. */
export function getDraftPlans(draft: Draft): CafePlanId[] {
  return toSearchEntry({
    slug: "",
    name: draft.name,
    addresses: [],
    locations: [],
    commune: draft.commune,
    instagram: "",
    description: draft.description,
    features: draft.features.map((label) => ({ label, slug: slugify(label) })),
    tags: [],
    imagePlaceholders: [],
    verificationStatus: "unverified",
    status: "draft",
  }).plans
}

/** Safari doesn't say which button took the focus, so none of them takes it. */
function keepFocus(event: MouseEvent<HTMLElement>) {
  if ((event.target as HTMLElement).closest("button")) event.preventDefault()
}

/** One open question: pick, or write whatever is missing. */
export function FeaturesPicker({ draft, update }: DraftFieldProps) {
  const [text, setText] = useState("")
  const typed = text.trim().replace(/\s+/g, " ")
  const query = slugify(typed)
  const has = (label: string) =>
    draft.features.some((item) => slugify(item) === slugify(label))
  const custom = draft.features.filter(
    (item) => !suggestions.some((option) => slugify(option) === slugify(item))
  )
  const options = [...suggestions, ...custom]

  function add(value: string) {
    const words = value
      .split(",")
      .map((word) => word.trim().replace(/\s+/g, " "))
      .filter((word) => slugify(word))
    update(({ features }) => {
      const next = [...features]
      for (const word of words) {
        // "wifi" typed by hand is the same as the "Wifi" on the list.
        const label =
          suggestions.find((option) => slugify(option) === slugify(word)) ??
          word[0].toUpperCase() + word.slice(1)
        if (!next.some((item) => slugify(item) === slugify(label)))
          next.push(label)
      }
      return { features: next }
    })
    setText("")
  }

  function toggle(label: string) {
    if (has(label)) {
      update(({ features }) => ({
        features: features.filter((item) => slugify(item) !== slugify(label)),
      }))
    } else add(label)
    setText("")
  }

  return (
    <div className="grid gap-4">
      <div className="relative" data-features="" onMouseDown={keepFocus}>
        <input
          aria-label="Escribe algo que tenga tu café"
          autoComplete="off"
          className={cn(bigInput, typed && "pr-28")}
          enterKeyHint="done"
          maxLength={80}
          // What's left typed counts too, without having to press anything.
          onBlur={(event) => {
            const isPicking = event.relatedTarget?.closest("[data-features]")
            if (typed && !isPicking) add(typed)
          }}
          onChange={({ target: { value } }) =>
            value.endsWith(",") && value.trim().length > 1
              ? add(value)
              : setText(value)
          }
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return
            event.preventDefault()
            if (typed) add(typed)
          }}
          placeholder="Música en vivo, café de Huila, juegos de mesa…"
          value={text}
        />
        {typed && (
          <button
            className="absolute inset-y-1.5 right-1.5 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground transition-[scale] duration-150 ease-out outline-none focus-visible:ring-3 focus-visible:ring-ring/50 motion-safe:active:scale-97"
            onClick={() => add(typed)}
            type="button"
          >
            Agregar
          </button>
        )}
      </div>
      <div
        className="flex flex-wrap gap-2"
        data-features=""
        onMouseDown={keepFocus}
      >
        {options.map((option) => {
          const isSelected = has(option)
          const isCustom = custom.includes(option)
          return (
            <button
              aria-label={isCustom ? `Quitar ${option}` : undefined}
              aria-pressed={isCustom ? undefined : isSelected}
              className={cn(
                chip,
                isSelected
                  ? "border-primary bg-primary text-primary-foreground"
                  : "hover:bg-muted",
                // Dimmed, not removed: the page stays still while typing.
                query && !slugify(option).includes(query) && "opacity-35"
              )}
              key={option}
              onClick={() => toggle(option)}
              type="button"
            >
              {isSelected && !isCustom && (
                <CheckIcon className="-ml-1 size-4" />
              )}
              <span className="truncate">{option}</span>
              {isCustom && <XIcon className="-mr-1 size-4 opacity-70" />}
            </button>
          )
        })}
      </div>
      <PlanStrip plans={getDraftPlans(draft)} />
    </div>
  )
}

const chip =
  "flex h-11 max-w-full items-center gap-1.5 rounded-full border px-4 font-medium transition-[background-color,color,opacity,scale] duration-150 ease-out outline-none focus-visible:ring-3 focus-visible:ring-ring/50 motion-safe:active:scale-97"
