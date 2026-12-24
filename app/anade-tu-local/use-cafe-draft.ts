"use client"

import { useSyncExternalStore } from "react"

import { emptyDraft, type Draft } from "@/app/anade-tu-local/cafe-draft"

// Kept in the browser, so leaving or signing in at the end loses nothing.
const storageKey = "coffee-index:nuevo-local"
const listeners = new Set<() => void>()
let memory: Draft | null = null

function read(): Draft {
  if (memory) return memory
  let draft = emptyDraft
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "{}")
    draft = { ...emptyDraft, ...saved }
  } catch {
    // Blocked or unreadable storage: start blank.
  }
  memory = draft
  return draft
}

function write(next: Draft) {
  memory = next
  try {
    localStorage.setItem(storageKey, JSON.stringify(next))
  } catch {
    // Private mode: it still lives in memory.
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export type UpdateDraft = (
  changes: Partial<Draft> | ((draft: Draft) => Partial<Draft>)
) => void

const update: UpdateDraft = (changes) => {
  const draft = read()
  write({
    ...draft,
    ...(typeof changes === "function" ? changes(draft) : changes),
  })
}

const reset = () => write(emptyDraft)

export function useCafeDraft() {
  const draft = useSyncExternalStore(subscribe, read, () => emptyDraft)
  return { draft, update, reset }
}

export type DraftFieldProps = {
  draft: Draft
  update: UpdateDraft
}
