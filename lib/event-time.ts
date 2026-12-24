/**
 * Events happen in Chile, whatever the time zone of the server or the browser.
 * "Local" values are what a form edits: "2026-05-30T19:00".
 */
const timeZone = "America/Santiago"

const localParts = new Intl.DateTimeFormat("sv-SE", {
  timeZone,
  dateStyle: "short",
  timeStyle: "medium",
})

export function toEventLocal(date: Date) {
  return localParts.format(date).replace(" ", "T").slice(0, 16)
}

/** Returns null when the value is not a complete date and time. */
export function fromEventLocal(local: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return null
  const target = Date.parse(`${local}:00Z`)
  if (Number.isNaN(target)) return null

  // Correct by the offset; twice, because it changes with daylight saving.
  let instant = target
  for (let i = 0; i < 2; i += 1) {
    instant += target - Date.parse(`${toEventLocal(new Date(instant))}:00Z`)
  }
  return new Date(instant)
}

function format(value: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("es-CL", { timeZone, ...options }).format(
    new Date(value)
  )
}

const shortDate = { day: "numeric", month: "short", year: "numeric" } as const
const shortTime = { hour: "2-digit", minute: "2-digit" } as const

/** Longer than a day; a party that ends past midnight still has one date. */
function spansDays(startsAt: string, endsAt: string) {
  return Date.parse(endsAt) - Date.parse(startsAt) > 24 * 60 * 60 * 1000
}

export function formatEventRange(startsAt: string, endsAt: string) {
  const date = format(startsAt, shortDate)

  return spansDays(startsAt, endsAt)
    ? `${date} - ${format(endsAt, shortDate)}`
    : `${date}, ${format(startsAt, shortTime)} - ${format(endsAt, shortTime)}`
}

/** "sábado, 19:00 a 22:00", to go next to the day and month. */
export function formatEventHours(startsAt: string, endsAt: string) {
  const time = { ...shortTime, hourCycle: "h23" } as const
  const starts = `${format(startsAt, { weekday: "long" })}, ${format(startsAt, time)}`

  return spansDays(startsAt, endsAt)
    ? `${starts} hasta el ${format(endsAt, { day: "numeric", month: "short" })}`
    : `${starts} a ${format(endsAt, time)}`
}

export function getEventDay(startsAt: string) {
  return {
    day: format(startsAt, { day: "numeric" }),
    month: format(startsAt, { month: "short" }).replace(".", ""),
  }
}
