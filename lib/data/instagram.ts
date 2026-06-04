import "server-only"

import { z } from "zod"

const instagramAssetsUrl = "https://coffee-index-api.felipetodev.workers.dev"

const instagramPostSchema = z.object({
  type: z.enum(["image", "video"]),
  url: z.url(),
  postUrl: z.url(),
})

export type InstagramPost = z.infer<typeof instagramPostSchema>

export async function getCafeInstagramPosts(
  username: string
): Promise<InstagramPost[]> {
  const normalizedUsername = normalizeInstagramUsername(username)

  if (!normalizedUsername) {
    return []
  }

  try {
    const response = await fetch(
      `${instagramAssetsUrl}/assets/${encodeURIComponent(normalizedUsername)}`,
      {
        headers: {
          "Content-Type": "application/json",
        },
        next: { revalidate: 60 * 60 * 24 }, // 24 hours
      }
    )

    if (!response.ok) {
      return []
    }

    const payload: unknown = await response.json()

    return normalizeInstagramPosts(payload)
  } catch {
    return []
  }
}

export function normalizeInstagramPosts(payload: unknown): InstagramPost[] {
  if (!Array.isArray(payload)) {
    return []
  }

  return payload
    .map((post) => instagramPostSchema.safeParse(post))
    .filter((result) => result.success)
    .map((result) => result.data)
}

function normalizeInstagramUsername(username: string) {
  return username.trim().replace("@", "")
}
