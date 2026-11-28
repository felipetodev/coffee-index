"use client"

import "leaflet/dist/leaflet.css"

import { useEffect, useRef, useState } from "react"
import type { Map as LeafletMap, Marker as LeafletMarker } from "leaflet"
import { MapPinIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { MapLocation } from "@/lib/types"
import { cn } from "@/lib/utils"

const TILE_URL =
  process.env.NEXT_PUBLIC_MAP_TILE_URL ??
  "https://tile.openstreetmap.org/{z}/{x}/{y}.png"
const TILE_ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_TILE_ATTRIBUTION ??
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
const LOCATED_ZOOM = 18

const PIN_HTML = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="currentColor" stroke="white" stroke-width="1.5" stroke-linejoin="round"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z"/><circle cx="12" cy="10" r="2.5" fill="white" stroke="none"/></svg>`

type LocatedPoint = { address: string; lat: number; lng: number }

type CafeMapProps = {
  locations: MapLocation[]
  name: string
  className?: string
}

export function CafeMap({ locations, name, className }: CafeMapProps) {
  const points = locations.filter(
    (location): location is LocatedPoint =>
      location.lat != null && location.lng != null
  )

  if (points.length === 0) {
    return (
      <MapFallback
        address={locations[0]?.address}
        className={className}
        name={name}
      />
    )
  }

  return <LeafletCafeMap className={className} name={name} points={points} />
}

function LeafletCafeMap({
  points,
  name,
  className,
}: {
  points: LocatedPoint[]
  name: string
  className?: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<LeafletMap | null>(null)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const pointsKey = points.map((p) => `${p.lat},${p.lng}`).join("|")

  useEffect(() => {
    const container = containerRef.current

    if (!container) {
      return
    }

    let disposed = false
    let map: LeafletMap | null = null

    // Leaflet touches `window` on import, so load it only in the browser.
    void import("leaflet").then((leaflet) => {
      // Leaflet is CommonJS; bundlers expose it on `default` or as named exports.
      const L = leaflet.default ?? leaflet

      if (disposed) {
        return
      }

      map = L.map(container, {
        center: [points[0].lat, points[0].lng],
        zoom: LOCATED_ZOOM,
        scrollWheelZoom: false,
        // One-finger drag would hijack page scroll on phones.
        dragging: !L.Browser.mobile,
        attributionControl: true,
      })

      L.tileLayer(TILE_URL, {
        attribution: TILE_ATTRIBUTION,
        maxZoom: 19,
      }).addTo(map)

      const icon = L.divIcon({
        className: "text-primary drop-shadow",
        html: PIN_HTML,
        iconSize: [32, 32],
        iconAnchor: [16, 30],
      })

      const markers: LeafletMarker[] = points.map((point) =>
        L.marker([point.lat, point.lng], {
          icon,
          title: name,
          alt: `${name}: ${point.address}`,
          keyboard: false,
        }).addTo(map!)
      )

      if (markers.length > 1) {
        map.fitBounds(
          L.latLngBounds(points.map((point) => [point.lat, point.lng])),
          { padding: [40, 40], maxZoom: LOCATED_ZOOM }
        )
      }

      mapRef.current = map
    })

    return () => {
      disposed = true
      map?.remove()
      mapRef.current = null
    }
    // pointsKey captures coordinate changes without depending on array identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pointsKey, name])

  function selectPoint(index: number) {
    setSelectedIndex(index)
    const point = points[index]
    mapRef.current?.flyTo([point.lat, point.lng], LOCATED_ZOOM, {
      duration: 0.6,
    })
  }

  return (
    <div
      className={cn(
        "relative isolate h-64 overflow-hidden rounded-lg border bg-muted",
        className
      )}
    >
      <div
        ref={containerRef}
        className="size-full"
        role="region"
        aria-label={`Mapa de ${name}`}
      />
      {points.length > 1 && (
        <div className="absolute top-3 left-3 z-[1000] flex max-w-[calc(100%-1.5rem)] gap-2 overflow-x-auto rounded-lg bg-background/90 p-2 shadow-sm ring-1 ring-border backdrop-blur">
          {points.map((point, index) => (
            <Button
              key={`${point.address}-${index}`}
              variant={index === selectedIndex ? "default" : "outline"}
              size="xs"
              onClick={() => selectPoint(index)}
            >
              {point.address}
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}

function MapFallback({
  address,
  className,
  name,
}: {
  address?: string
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
        <div>
          <p className="font-medium text-foreground">{name}</p>
          {address && <p className="mt-1">{address}</p>}
        </div>
      </div>
    </div>
  )
}
