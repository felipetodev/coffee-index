"use client"

import { MapPinIcon } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { googleMapsEmbedUrl } from "@/lib/google-maps"
import type { MapLocation } from "@/lib/types"
import { cn } from "@/lib/utils"

type CafeMapProps = {
  locations: MapLocation[]
  name: string
  /** Completes addresses that don't name their city. */
  commune?: string
  className?: string
}

export function CafeMap({ locations, name, commune, className }: CafeMapProps) {
  const [selectedIndex, setSelectedIndex] = useState(0)
  const places = locations.filter((location) => location.address.trim())
  const selected = places[selectedIndex] ?? places[0]

  if (!selected) return <MapFallback className={className} name={name} />

  return (
    <div
      className={cn(
        "flex h-64 flex-col overflow-hidden rounded-lg border bg-muted",
        className
      )}
    >
      {places.length > 1 && (
        <div className="flex shrink-0 [scrollbar-width:none] gap-1 overflow-x-auto border-b bg-background p-1">
          {places.map((place, index) => (
            <Button
              aria-pressed={place === selected}
              className="rounded-full"
              key={`${place.address}-${index}`}
              onClick={() => setSelectedIndex(index)}
              size="sm"
              variant={place === selected ? "default" : "ghost"}
            >
              {place.address}
            </Button>
          ))}
        </div>
      )}
      <iframe
        allowFullScreen
        className="min-h-0 w-full flex-1 border-0"
        // A new frame per place, so the back button doesn't walk the maps.
        key={selected.address}
        loading="lazy"
        src={googleMapsEmbedUrl(name, selected.address, commune)}
        title={`Mapa de ${name}: ${selected.address}`}
      />
    </div>
  )
}

function MapFallback({
  className,
  name,
}: {
  className?: string
  name: string
}) {
  return (
    <div
      className={cn(
        "grid h-64 place-items-center rounded-lg border border-dashed bg-muted/30 p-4 text-center text-sm text-muted-foreground",
        className
      )}
    >
      <div className="flex max-w-sm flex-col items-center gap-3">
        <MapPinIcon className="text-foreground" />
        <p className="font-medium text-foreground">{name}</p>
      </div>
    </div>
  )
}
