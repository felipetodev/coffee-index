import { slugify } from "@/lib/slug"

export type HourRow = { days: string; from: string; to: string }

export const dayOptions = [
  "Lunes a viernes",
  "Lunes a sábado",
  "Todos los días",
  "Sábado y domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
  "Festivos",
]

const hourLine =
  /^(.+?)[\s:]+(\d{1,2})(?:[:.](\d{2}))?\s*(?:-|–|a)\s*(\d{1,2})(?:[:.](\d{2}))?(?:\s*h(?:rs?|s)?\.?)?$/i

/** Editable rows, or null when the text is more free-form than that. */
export function parseHours(text: string): HourRow[] | null {
  const rows = text
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => {
      const match = line.trim().match(hourLine)
      const days = dayOptions.find(
        (option) => slugify(option) === slugify(match?.[1] ?? "")
      )
      if (!match || !days) return null
      return {
        days,
        from: `${match[2].padStart(2, "0")}:${match[3] ?? "00"}`,
        to: `${match[4].padStart(2, "0")}:${match[5] ?? "00"}`,
      }
    })

  return rows.every((row) => row !== null) ? rows : null
}

export function formatHours(rows: HourRow[]) {
  const short = (time: string) => time.replace(/^0/, "")
  return rows
    .map((row) => `${row.days} ${short(row.from)} - ${short(row.to)}`)
    .join("\n")
}

const week = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"]
const dayGroups: Record<string, string[]> = {
  "Lunes a viernes": week,
  "Lunes a sábado": [...week, "Sábado"],
  "Todos los días": [...week, "Sábado", "Domingo"],
  "Sábado y domingo": ["Sábado", "Domingo"],
}

/** The days most likely missing, given the ones already listed. */
export function nextDays(rows: HourRow[]) {
  const covered = rows.flatMap((row) => dayGroups[row.days] ?? [row.days])
  const isFree = (option: string) =>
    (dayGroups[option] ?? [option]).every((day) => !covered.includes(day))
  return (
    ["Lunes a viernes", "Sábado y domingo", ...dayOptions.slice(4)].find(
      isFree
    ) ?? "Festivos"
  )
}
