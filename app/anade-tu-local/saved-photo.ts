// Next to the draft, which only holds text: signing in with Google at the end
// reloads the page, and the photo has to survive it too.
const cacheName = "coffee-index:nuevo-local"
const key = "/nuevo-local/foto.jpg"

/** Best effort: where it can't be kept, it still lives in the open page. */
export async function savePhoto(file: File | null) {
  try {
    const cache = await caches.open(cacheName)
    if (file) await cache.put(key, new Response(file))
    else await cache.delete(key)
  } catch {
    // Private mode or no space left.
  }
}

export async function loadPhoto() {
  try {
    const response = await (await caches.open(cacheName)).match(key)
    if (!response) return null
    return new File([await response.blob()], "foto.jpg", { type: "image/jpeg" })
  } catch {
    return null
  }
}
