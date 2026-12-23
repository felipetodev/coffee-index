import { MapPinIcon } from "lucide-react"

import { googleMapsEmbedUrl } from "@/lib/google-maps"
import { cn } from "@/lib/utils"

type CafeMapProps = {
  address: string
  name: string
  /** Completes addresses that don't name their city. */
  commune?: string
  className?: string
}

export function CafeMap({ address, name, commune, className }: CafeMapProps) {
  if (!address.trim()) {
    return (
      <div
        className={cn(
          "flex h-64 flex-col items-center justify-center gap-3 rounded-lg border border-dashed bg-muted/30 p-4 text-center text-sm font-medium",
          className
        )}
      >
        <MapPinIcon />
        {name}
      </div>
    )
  }

  return (
    <div
      className={cn(
        "h-64 overflow-hidden rounded-lg border bg-muted",
        className
      )}
    >
      <iframe
        allowFullScreen
        className="size-full border-0"
        // A new frame per place, so the back button doesn't walk the maps.
        key={address}
        loading="lazy"
        src={googleMapsEmbedUrl(name, address, commune)}
        title={`Mapa de ${name}: ${address}`}
      />
    </div>
  )
}
