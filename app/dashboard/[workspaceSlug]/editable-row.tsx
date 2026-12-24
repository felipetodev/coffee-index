"use client"

import { Collapsible } from "@base-ui/react/collapsible"
import { ChevronDownIcon, type LucideIcon } from "lucide-react"
import { useState, type ReactNode } from "react"

import { cn } from "@/lib/utils"

export type EditableRowState = {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
}

export function RowIcon({ icon: Icon }: { icon: LucideIcon }) {
  return <Icon className="size-5 shrink-0 text-muted-foreground" />
}

/** One line with the current value that opens into its editor. */
export function EditableRow({
  elementId,
  leading,
  label,
  summary,
  add,
  help,
  canEdit,
  isOpen,
  onOpenChange,
  footer,
  panelClassName = "sm:pl-12",
  children,
}: EditableRowState & {
  elementId: string
  leading: ReactNode
  label: string
  /** Current value in one line; empty when there is none. */
  summary: string
  /** Shown instead of the value while it is empty. */
  add?: string
  help?: string
  canEdit: boolean
  /** Always visible, even while the row is closed. */
  footer?: ReactNode
  /** Lines the editor up with the label. */
  panelClassName?: string
  children: ReactNode
}) {
  const [hasOpened, setHasOpened] = useState(false)
  const isEmpty = !summary

  if (isOpen && !hasOpened) setHasOpened(true)

  const content = (
    <>
      {leading}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{label}</span>
        <span className="block truncate text-sm text-muted-foreground">
          {summary || (canEdit ? add : "Sin información")}
        </span>
      </span>
    </>
  )

  if (!canEdit) {
    return (
      <div>
        <div className="flex min-h-16 items-center gap-3 px-4 py-3">
          {content}
        </div>
        {footer}
      </div>
    )
  }

  return (
    <Collapsible.Root id={elementId} onOpenChange={onOpenChange} open={isOpen}>
      <Collapsible.Trigger className="group/row flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left transition-[background-color] duration-150 ease-out outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset">
        {content}
        <span
          className={cn(
            "flex h-8 shrink-0 items-center gap-1 rounded-lg px-2.5 text-sm font-medium",
            isEmpty && !isOpen && "bg-primary text-primary-foreground"
          )}
        >
          {isOpen ? "Cerrar" : isEmpty ? "Agregar" : "Cambiar"}
          <ChevronDownIcon className="size-4 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-data-panel-open/row:rotate-180 motion-reduce:transition-none" />
        </span>
      </Collapsible.Trigger>
      {footer}
      <Collapsible.Panel
        className="h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none [&[hidden]]:hidden"
        keepMounted
      >
        <div className={cn("px-4 pt-1 pb-5", panelClassName)}>
          {help && <p className="mb-4 text-sm text-muted-foreground">{help}</p>}
          {hasOpened && children}
        </div>
      </Collapsible.Panel>
    </Collapsible.Root>
  )
}
