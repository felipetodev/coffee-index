"use client"

import { useId, type ReactNode } from "react"

/** 16px or more: below that, iOS zooms into the page. */
export const bigInput =
  "h-13 w-full min-w-0 rounded-xl border border-input bg-background px-4 text-lg transition-[border-color,box-shadow] duration-150 ease-out outline-none placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:bg-input/30"

export function FieldError({
  id,
  children,
}: {
  id: string
  children?: string
}) {
  return (
    <p
      className="text-sm text-destructive empty:hidden"
      id={id}
      role={children ? "alert" : undefined}
    >
      {children}
    </p>
  )
}

export function LabeledField({
  label,
  hint,
  error,
  children,
}: {
  label: string
  hint?: string
  error?: string
  children: (ids: { id: string; errorId: string }) => ReactNode
}) {
  const id = useId()
  const errorId = `${id}-error`
  return (
    <div className="grid gap-2">
      <label className="font-medium" htmlFor={id}>
        {label}
      </label>
      {children({ id, errorId })}
      {error && <FieldError id={errorId}>{error}</FieldError>}
      {hint && !error && (
        <p className="text-sm text-muted-foreground">{hint}</p>
      )}
    </div>
  )
}

export function TextButton({
  onClick,
  children,
}: {
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      className="flex h-9 items-center rounded-md text-sm font-medium text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  )
}
