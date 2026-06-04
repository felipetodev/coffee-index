"use client"

import { useEffect } from "react"

export function CafeProfileVisitTracker({ cafeId }: { cafeId?: string }) {
  useEffect(() => {
    if (!cafeId) {
      return
    }

    const controller = new AbortController()

    fetch(`/api/cafes/${cafeId}/visit`, {
      method: "POST",
      signal: controller.signal,
    }).catch(() => {
      // Visit tracking should never interrupt the public cafe profile.
    })

    return () => {
      controller.abort()
    }
  }, [cafeId])

  return null
}
