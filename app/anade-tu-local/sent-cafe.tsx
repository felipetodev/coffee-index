"use client"

import { CheckIcon, ExternalLinkIcon } from "lucide-react"
import Link from "next/link"
import { useEffect, useRef } from "react"

import { getHoursText, type Draft } from "@/app/anade-tu-local/cafe-draft"
import { getDraftPlans } from "@/app/anade-tu-local/features-picker"
import { TextButton } from "@/app/anade-tu-local/fields"
import { CafeMap } from "@/components/cafe-map"
import { Button } from "@/components/ui/button"
import { ReactMarkdown } from "@/components/ui/markdown"
import { getCafePlan } from "@/lib/cafe-plans"
import { instagramUrl } from "@/lib/social-links"

/** What was sent, the way visitors will see it. */
export function SentCafe({
  draft,
  onRestart,
}: {
  draft: Draft
  onRestart: () => void
}) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const plans = getDraftPlans(draft)
  const addresses = draft.addresses.filter((address) => address.trim())
  const hours = draft.hasHours ? getHoursText(draft) : ""

  useEffect(() => {
    // The send button is gone; screen readers continue from here.
    headingRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <>
      <div className="grid gap-2 rounded-2xl bg-emerald-50 p-5 text-emerald-950 duration-250 ease-out motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-2 dark:bg-emerald-400/10 dark:text-emerald-50">
        <h1
          className="flex items-center gap-2 text-xl font-medium tracking-tight outline-none"
          ref={headingRef}
          tabIndex={-1}
        >
          <CheckIcon className="size-5 shrink-0" />
          Recibimos {draft.name}
        </h1>
        <p className="opacity-85">
          Lo vamos a revisar y te avisamos al correo de tu cuenta cuando esté
          publicado. Se va a ver así.
        </p>
      </div>

      {hours && (
        <p className="text-2xl leading-snug font-medium tracking-tight whitespace-pre-line tabular-nums">
          {hours}
        </p>
      )}

      {(draft.description.trim() || draft.features.length > 0) && (
        <section className="flex flex-col gap-6">
          {draft.description.trim() && (
            <ReactMarkdown containerClassName="flex flex-col gap-4 text-pretty wrap-break-word [&_p]:line-clamp-none [&_p]:text-xl [&_p]:leading-relaxed [&_p]:text-foreground">
              {draft.description}
            </ReactMarkdown>
          )}
          {plans.length > 0 && (
            <ul
              aria-label="Bueno para"
              className="flex flex-wrap gap-x-6 gap-y-3"
            >
              {plans.map((id) => {
                const plan = getCafePlan(id)
                return (
                  <li className="flex items-center gap-2 font-medium" key={id}>
                    <plan.icon className="size-5" strokeWidth={1.75} />
                    {plan.label}
                  </li>
                )
              })}
            </ul>
          )}
          {draft.features.length > 0 && (
            <p className="text-muted-foreground first-letter:uppercase">
              {draft.features.join(", ")}
            </p>
          )}
        </section>
      )}

      <section className="flex flex-col gap-4">
        {addresses.map((address) => (
          <h2
            className="text-2xl font-medium tracking-tight wrap-break-word"
            key={address}
          >
            {address}
          </h2>
        ))}
        <CafeMap
          address={addresses[0]}
          className="h-80 rounded-2xl"
          commune={draft.commune}
          name={draft.name}
        />
        <a
          className="mt-2 flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          href={instagramUrl(draft.instagram)}
          rel="noreferrer"
          target="_blank"
        >
          @{draft.instagram}
          <ExternalLinkIcon className="size-3.5" />
        </a>
      </section>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Button
          className="h-12 rounded-full px-6 text-base"
          nativeButton={false}
          render={<Link href="/" />}
        >
          Ver el catálogo
        </Button>
        <TextButton onClick={onRestart}>Agregar otro café</TextButton>
      </div>
    </>
  )
}
