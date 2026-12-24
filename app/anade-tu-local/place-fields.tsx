"use client"

import { PlusIcon, XIcon } from "lucide-react"
import { useEffect, useId, useState } from "react"

import { communes, findCommune } from "@/app/anade-tu-local/cafe-draft"
import { bigInput, FieldError, LabeledField } from "@/app/anade-tu-local/fields"
import type { DraftFieldProps } from "@/app/anade-tu-local/use-cafe-draft"
import { CafeMap } from "@/components/cafe-map"
import { Button } from "@/components/ui/button"

function useSettled<T>(value: T, delay: number) {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return settled
}

/** Address, commune and a map to check they're right. */
export function PlaceFields({
  draft,
  update,
  addressError,
  communeError,
}: DraftFieldProps & {
  addressError?: string
  communeError?: string
}) {
  const listId = useId()
  const [active, setActive] = useState(0)
  const address = draft.addresses[active] ?? draft.addresses[0]
  const place = useSettled(
    address.trim().length >= 5 && draft.commune.trim().length >= 2
      ? `${address.trim()}|${draft.commune.trim()}`
      : "",
    700
  )
  const [shownAddress, shownCommune] = place.split("|")

  function setAddress(index: number, value: string) {
    const addresses = draft.addresses.map((item, i) =>
      i === index ? value : item
    )
    const found = draft.hasOwnCommune ? null : findCommune(value)
    update({ addresses, ...(found ? { commune: found } : {}) })
  }

  return (
    <div className="grid gap-5">
      <LabeledField
        label={draft.addresses.length > 1 ? "Direcciones" : "Dirección"}
      >
        {({ id, errorId }) => (
          <div className="grid gap-2">
            {draft.addresses.map((item, index) => (
              <div className="flex gap-1" key={index}>
                <input
                  aria-describedby={errorId}
                  aria-invalid={index === 0 && Boolean(addressError)}
                  aria-label={index > 0 ? `Dirección ${index + 1}` : undefined}
                  autoComplete="street-address"
                  className={bigInput}
                  data-field={index === 0 ? "address" : undefined}
                  id={index === 0 ? id : undefined}
                  onChange={(event) => setAddress(index, event.target.value)}
                  onFocus={() => setActive(index)}
                  placeholder="Av. Italia 1234, local 2"
                  value={item}
                />
                {draft.addresses.length > 1 && (
                  <Button
                    aria-label={`Quitar dirección ${index + 1}`}
                    className="size-13 rounded-xl"
                    onClick={() => {
                      setActive(0)
                      update({
                        addresses: draft.addresses.filter(
                          (_, i) => i !== index
                        ),
                      })
                    }}
                    size="icon"
                    type="button"
                    variant="ghost"
                  >
                    <XIcon />
                  </Button>
                )}
              </div>
            ))}
            <FieldError id={errorId}>{addressError}</FieldError>
            <button
              className="flex h-9 w-fit items-center gap-1.5 rounded-md text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
              onClick={() => update({ addresses: [...draft.addresses, ""] })}
              type="button"
            >
              <PlusIcon className="size-4" />
              Tengo otra sede
            </button>
          </div>
        )}
      </LabeledField>
      <LabeledField error={communeError} label="Comuna">
        {({ id, errorId }) => (
          <>
            <input
              aria-describedby={errorId}
              aria-invalid={Boolean(communeError)}
              autoComplete="off"
              className={bigInput}
              data-field="commune"
              id={id}
              list={listId}
              onChange={(event) =>
                update({
                  commune: event.target.value,
                  hasOwnCommune: event.target.value !== "",
                })
              }
              placeholder="Providencia"
              value={draft.commune}
            />
            <datalist id={listId}>
              {communes.map((commune) => (
                <option key={commune} value={commune} />
              ))}
            </datalist>
          </>
        )}
      </LabeledField>
      {place && (
        <figure className="grid gap-2 duration-300 ease-out motion-safe:animate-in motion-safe:fade-in">
          <CafeMap
            address={shownAddress}
            className="h-80 rounded-2xl"
            commune={shownCommune}
            key={place}
            name={draft.name || "tu café"}
          />
          <figcaption className="text-sm text-muted-foreground">
            ¿El pin no está en tu local? Revisa el número y la comuna.
          </figcaption>
        </figure>
      )}
    </div>
  )
}
