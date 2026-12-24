/**
 * Reads the hours owners type by hand ("L-V: 8 a 20:30"). Anything it doesn't
 * fully understand returns null, so the page shows the text instead of
 * promising a cafe is open.
 */

/** Minutes from midnight; `to` can pass 1440 when it closes after midnight. */
type Range = { from: number; to: number }
/** Monday first; null when the text doesn't mention the day. */
export type Week = (Range[] | null)[]
type Schedule = { branch: string | null; week: Week }

export const dayNames = [
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
  "domingo",
]

const days: [RegExp, number][] = [
  [/^(lunes|lun|lu|l)$/, 0],
  [/^(martes|mar|ma)$/, 1],
  [/^(miercoles|mier|mie|mi|x)$/, 2],
  [/^(jueves|jue|ju|j)$/, 3],
  [/^(viernes|vier|vie|vi|v)$/, 4],
  [/^(sabados?|sab|sa|s)$/, 5],
  [/^(domingos?|dom|do|d)$/, 6],
]

type Token =
  | { type: "day"; day: number }
  | { type: "time"; minutes: number; half: "am" | "pm" | null }
  | { type: "to" | "and" | "break" | "closed" | "holiday" | "all" }

function tokenize(text: string): Token[] | null {
  const clean = text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/🔒/gu, " cerrado ")
    .replace(/\p{Extended_Pictographic}|\uFE0F/gu, " ")
    .replace(/todos los dias/g, " todos ")
  const pattern =
    /(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?\s*(?:horas|hrs?|hs?)?(?![a-z\d])|([a-z]+)|([-–—/])|([.,;\n|])|([:=\s\r]+)|(.)/g
  const tokens: Token[] = []

  for (const match of clean.matchAll(pattern)) {
    const [, hour, minute, half, word, dash, stop, , unknown] = match
    if (unknown) return null
    if (hour) {
      const minutes = Number(hour) * 60 + Number(minute ?? 0)
      if (minutes > 1440 || Number(minute ?? 0) > 59) return null
      tokens.push({
        type: "time",
        minutes,
        half: (half as "am" | "pm") ?? null,
      })
    } else if (word) {
      const day = days.find(([name]) => name.test(word))?.[1]
      if (day !== undefined) tokens.push({ type: "day", day })
      else if (word === "a") tokens.push({ type: "to" })
      else if (word === "y") tokens.push({ type: "and" })
      else if (/^cerrad[oa]s?$/.test(word)) tokens.push({ type: "closed" })
      else if (/^(festivos?|feriados?)$/.test(word))
        tokens.push({ type: "holiday" })
      else if (word === "todos") tokens.push({ type: "all" })
      else if (word !== "de") return null
    } else if (dash) tokens.push({ type: "to" })
    else if (stop) tokens.push({ type: "break" })
  }
  return tokens
}

function toRange(
  from: Extract<Token, { type: "time" }>,
  to: Extract<Token, { type: "time" }>
): Range | null {
  const at = ({ minutes, half }: typeof from) =>
    half === "pm" && minutes < 720 ? minutes + 720 : minutes
  const start = at(from)
  let end = at(to)
  // "10 a 8" closes at 20:00.
  if (end <= start && !to.half && end + 720 > start && end < 720) end += 720
  if (end <= start) end += 1440
  return end - start > 18 * 60 ? null : { from: start, to: end }
}

function parseWeek(text: string): Week | null {
  const tokens = tokenize(text)
  if (!tokens) return null

  const week: Week = Array(7).fill(null)
  let index = 0
  let selected = new Set<number>()
  let hasSubject = false
  let isWritten = false
  const orphan: Range[] = []
  const next = (offset = 0) => tokens[index + offset]

  while (index < tokens.length) {
    const token = next()

    if (
      token.type === "day" ||
      token.type === "holiday" ||
      token.type === "all"
    ) {
      if (isWritten) {
        selected = new Set()
        isWritten = false
      }
      hasSubject = true
      if (token.type === "all") for (let d = 0; d < 7; d++) selected.add(d)
      if (token.type === "day") {
        const after = next(2)
        const isSpan = next(1)?.type === "to" && after?.type === "day"
        if (isSpan && after.type === "day" && after.day > token.day) {
          // "Sab-Dom-Feriados" also reads as a list, with the same result.
          for (let d = token.day; d <= after.day; d++) selected.add(d)
          index += 3
          continue
        }
        selected.add(token.day)
      }
      index++
    } else if (token.type === "time") {
      const second = next(1)?.type === "to" ? next(2) : next(1)
      if (second?.type !== "time") return null
      const range = toRange(token, second)
      if (!range) return null
      index += next(1)?.type === "to" ? 3 : 2
      if (!hasSubject) {
        orphan.push(range)
        continue
      }
      for (const day of selected) {
        week[day] = isWritten ? [...(week[day] ?? []), range] : [range]
      }
      isWritten = true
    } else if (token.type === "closed") {
      if (!hasSubject) return null
      for (const day of selected) week[day] = []
      isWritten = true
      index++
    } else index++
  }

  // "09:00 a 20:00. Lunes - domingo"
  if (orphan.length > 0) {
    if (isWritten || selected.size === 0) return null
    for (const day of selected) week[day] = orphan
    isWritten = true
  }
  return isWritten && week.some(Boolean) ? week : null
}

export function parseSchedules(text?: string | null): Schedule[] | null {
  if (!text?.trim()) return null
  if (!text.includes("📍")) {
    const week = parseWeek(text)
    return week && [{ branch: null, week }]
  }

  const schedules = text
    .split("📍")
    .filter((part) => part.trim())
    .map((part) => {
      const name = part.match(/^\s*([^:\d]+?)\s*(?::|(?=\s(?:lun|mar?|\d)))/i)
      if (!name) return null
      const week = parseWeek(part.slice(name[0].length))
      return week && { branch: name[1].trim(), week }
    })
  return schedules.every((schedule) => schedule !== null) ? schedules : null
}

function formatTime(minutes: number) {
  const time = minutes % 1440
  return `${Math.floor(time / 60)}:${String(time % 60).padStart(2, "0")}`
}

export function formatRanges(ranges: Range[] | null) {
  if (!ranges || ranges.length === 0) return "Cerrado"
  return ranges
    .map((range) => `${formatTime(range.from)} a ${formatTime(range.to)}`)
    .join(" y ")
}

/** Weekday (Monday is 0) and minutes in Chile, wherever the visitor is. */
export function chileTime(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Santiago",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date)
  const get = (type: string) => parts.find((part) => part.type === type)!.value
  return {
    day: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(
      get("weekday")
    ),
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  }
}

type Status = {
  tone: "open" | "closing" | "closed"
  label: string
  detail: string
}

export function getStatus(week: Week, date: Date): Status {
  const { day, minutes } = chileTime(date)
  const yesterday = (week[(day + 6) % 7] ?? []).map((range) => ({
    from: range.from - 1440,
    to: range.to - 1440,
  }))
  const today = week[day] ?? []
  const current = [...yesterday, ...today].find(
    (range) => minutes >= range.from && minutes < range.to
  )

  if (current) {
    const left = current.to - minutes
    return left <= 45
      ? {
          tone: "closing",
          label: "Cierra pronto",
          detail: `en ${left} min, a las ${formatTime(current.to)}`,
        }
      : {
          tone: "open",
          label: "Abierto ahora",
          detail: `cierra a las ${formatTime(current.to)}`,
        }
  }

  for (let offset = 0; offset < 8; offset++) {
    const range = (week[(day + offset) % 7] ?? []).find(
      (option) => offset > 0 || option.from > minutes
    )
    if (!range) continue
    const when =
      offset === 0
        ? "hoy"
        : offset === 1
          ? "mañana"
          : `el ${dayNames[(day + offset) % 7]}`
    return {
      tone: "closed",
      label: "Cerrado",
      detail: `abre ${when} a las ${formatTime(range.from)}`,
    }
  }
  return { tone: "closed", label: "Cerrado", detail: "" }
}

function toPlainText(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
}

/** The week of each address, in order, when the text lists several branches. */
export function getWeeks(
  addresses: string[],
  hoursText?: string | null
): (Week | null)[] {
  const schedules = parseSchedules(hoursText)
  if (!schedules) return addresses.map(() => null)
  if (schedules.length === 1 && !schedules[0].branch) {
    return addresses.map(() => schedules[0].week)
  }

  const matched = addresses.map(
    (address) =>
      schedules.find((schedule) =>
        toPlainText(schedule.branch ?? "")
          .split(/[\s.]+/)
          .some(
            (word) => word.length > 2 && toPlainText(address).includes(word)
          )
      ) ?? null
  )
  // "Centro" isn't in any address, but it's the only one left on both sides.
  const free = schedules.filter((schedule) => !matched.includes(schedule))
  const missing = matched.filter((schedule) => !schedule).length
  return matched.map(
    (schedule) =>
      (schedule ?? (free.length === 1 && missing === 1 ? free[0] : null))
        ?.week ?? null
  )
}
