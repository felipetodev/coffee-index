import type { CafeViewModel } from "@/lib/types"

export function isVerifiedCafe(cafe: CafeViewModel) {
  return cafe.verificationStatus === "verified"
}

function shuffle<T>(items: T[]): T[] {
  const result = [...items]

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }

  return result
}

/**
 * Verified cafes always come first; both groups are shuffled. Call it on the
 * server only: shuffling during a client render would break hydration.
 */
export function shuffleVerifiedFirst(cafes: CafeViewModel[]) {
  return [
    ...shuffle(cafes.filter(isVerifiedCafe)),
    ...shuffle(cafes.filter((cafe) => !isVerifiedCafe(cafe))),
  ]
}
