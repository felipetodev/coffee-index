/** Lets people type "tucafe.cl"; handles like "@tucafe" stay as they are. */
export function withProtocol(url: string) {
  const trimmed = url.trim()
  return !trimmed || /^https?:\/\//.test(trimmed) || trimmed.startsWith("@")
    ? trimmed
    : `https://${trimmed}`
}

/** An empty value is fine: links are always optional. */
export function isLink(url: string) {
  return !url.trim() || /^\S+\.\S{2,}$/.test(url.trim())
}
