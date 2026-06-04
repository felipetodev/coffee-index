export const visitorCookieName = "coffee_index_visitor_id"
export const visitorCookieMaxAge = 60 * 60 * 24 * 365 * 5

const visitorIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function createSignedVisitorCookieValue(
  visitorId = crypto.randomUUID()
) {
  if (!visitorIdPattern.test(visitorId)) {
    return null
  }

  const signature = await signVisitorId(visitorId)

  if (!signature) {
    return null
  }

  return `${visitorId}.${signature}`
}

export async function getVerifiedGuestVisitorId(cookieValue?: string | null) {
  if (!cookieValue) {
    return null
  }

  const [visitorId, signature, ...extraParts] = cookieValue.split(".")

  if (extraParts.length > 0 || !visitorId || !signature) {
    return null
  }

  if (!visitorIdPattern.test(visitorId)) {
    return null
  }

  const expectedSignature = await signVisitorId(visitorId)

  if (!expectedSignature || !timingSafeEqual(signature, expectedSignature)) {
    return null
  }

  return visitorId
}

async function signVisitorId(visitorId: string) {
  const secret = getVisitorCookieSecret()

  if (!secret) {
    return null
  }

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  )
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(visitorId)
  )

  return base64UrlEncode(signature)
}

function getVisitorCookieSecret() {
  return (
    process.env.VISITOR_COOKIE_SECRET ?? process.env.CLERK_SECRET_KEY ?? null
  )
}

function base64UrlEncode(value: ArrayBuffer) {
  return btoa(String.fromCharCode(...new Uint8Array(value)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "")
}

function timingSafeEqual(a: string, b: string) {
  const aBytes = new TextEncoder().encode(a)
  const bBytes = new TextEncoder().encode(b)

  if (aBytes.length !== bBytes.length) {
    return false
  }

  let diff = 0

  for (let index = 0; index < aBytes.length; index += 1) {
    diff |= aBytes[index] ^ bBytes[index]
  }

  return diff === 0
}
