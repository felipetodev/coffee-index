"use client"

import { XIcon } from "lucide-react"
import { useState, type ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { slugify } from "@/lib/slug"
import { cn } from "@/lib/utils"

export const inputClassName = "h-10 bg-background"
export const textareaClassName =
  "w-full rounded-lg border border-input bg-background px-2.5 py-2 text-base leading-6 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"

export const selectClassName =
  "h-10 rounded-lg border border-input bg-background px-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"

export function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: ReactNode
}) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      {label}
      {children}
      {hint && (
        <span className="text-xs font-normal text-muted-foreground">
          {hint}
        </span>
      )}
    </label>
  )
}

const halfHours = Array.from(
  { length: 48 },
  (_, i) =>
    `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`
)

/** Always 24 hours; the native time input follows the device language. */
export function TimeSelect({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  const options = halfHours.includes(value)
    ? halfHours
    : [...halfHours, value].sort()

  return (
    <select
      aria-label={label}
      className={cn(selectClassName, "w-22 tabular-nums")}
      onChange={(event) => onChange(event.target.value)}
      value={value}
    >
      {options.map((time) => (
        <option key={time}>{time}</option>
      ))}
    </select>
  )
}

/** A list of short words, added one by one or separated by commas. */
export function WordsInput({
  words,
  onChange,
  label,
  placeholder,
}: {
  words: string[]
  onChange: (words: string[]) => void
  label: string
  placeholder: string
}) {
  const [text, setText] = useState("")
  // Whatever is left typed also counts when saving, but stays in the input: a
  // new chip on blur would move the save button from under the pointer.
  const [typed, setTyped] = useState<string[]>([])
  const added = words.filter((word) => !typed.includes(word))

  function commit() {
    const next = text
      .split(",")
      .map((word) => word.trim())
      .filter(
        (word, index, all) =>
          word &&
          ![...added, ...all.slice(0, index)].some(
            (item) => slugify(item) === slugify(word)
          )
      )
    if (next.length === 0 && typed.length === 0) return
    setTyped(next)
    onChange([...added, ...next])
  }

  function add() {
    commit()
    setText("")
    setTyped([])
  }

  return (
    <div className="grid gap-2">
      {added.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {added.map((word) => (
            <li
              className="flex h-9 items-center rounded-full border bg-background pl-3.5 text-sm font-medium"
              key={word}
            >
              {word}
              <button
                aria-label={`Quitar ${word}`}
                className="grid size-9 place-items-center rounded-full text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                onClick={() => onChange(words.filter((item) => item !== word))}
                type="button"
              >
                <XIcon className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <Input
          aria-label={label}
          className={inputClassName}
          onBlur={commit}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || !text.trim()) return
            event.preventDefault()
            add()
          }}
          placeholder={placeholder}
          value={text}
        />
        <Button
          className="h-10"
          disabled={!text.trim()}
          onClick={add}
          type="button"
          variant="outline"
        >
          Agregar
        </Button>
      </div>
    </div>
  )
}
