"use client"

import { useEffect, useState, useTransition } from "react"
import Link from "next/link"
import { BellIcon, CheckIcon, XIcon } from "lucide-react"
import { useClerk, useOrganizationList } from "@clerk/nextjs"
import { toast } from "sonner"

import {
  getEventNotificationsAction,
  markEventNotificationsReadAction,
  rejectOrganizationInvitationAction,
  syncAcceptedOrganizationInvitationAction,
} from "@/components/event-notifications-actions"
import type { EventNotificationViewModel } from "@/lib/data/events"
import { Button } from "@/components/ui/button"

/** Null when they can't be loaded. The bell must never take the page down. */
async function loadNotifications() {
  try {
    return await getEventNotificationsAction()
  } catch {
    return null
  }
}

export function EventNotificationsBell() {
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState<
    EventNotificationViewModel[]
  >([])
  const [hasFailed, setHasFailed] = useState(false)
  const [actingInvitationId, setActingInvitationId] = useState<string | null>(
    null
  )
  const [isPending, startTransition] = useTransition()
  const clerk = useClerk()
  const { isLoaded, userInvitations } = useOrganizationList({
    userInvitations: {
      infinite: false,
      keepPreviousData: true,
      status: "pending",
    },
  })
  const invitations = userInvitations.data ?? []
  const unreadCount =
    notifications.filter((item) => !item.readAt).length + invitations.length

  useEffect(() => {
    startTransition(async () => {
      const loaded = await loadNotifications()
      if (loaded) setNotifications(loaded)
    })
  }, [])

  function toggleOpen() {
    const nextOpen = !open
    setOpen(nextOpen)

    if (!nextOpen) {
      return
    }

    startTransition(async () => {
      const loaded = await loadNotifications()
      setHasFailed(!loaded)

      if (!loaded) {
        return
      }

      setNotifications(loaded)

      const unreadIds = loaded
        .filter((item) => !item.readAt)
        .map((item) => item.id)

      if (unreadIds.length > 0) {
        try {
          await markEventNotificationsReadAction(unreadIds)
        } catch {
          // They stay unread and get marked the next time it opens.
          return
        }

        setNotifications(
          loaded.map((item) => ({
            ...item,
            readAt: item.readAt ?? new Date().toISOString(),
          }))
        )
      }
    })
  }

  function acceptInvitation(invitationId: string) {
    const invitation = invitations.find((item) => item.id === invitationId)

    if (!invitation) {
      return
    }

    startTransition(async () => {
      setActingInvitationId(invitation.id)

      try {
        await invitation.accept()
        // Clerk's webhook also syncs it, so a failure here isn't final.
        await syncAcceptedOrganizationInvitationAction(
          invitation.publicOrganizationData.id
        ).catch(() => {})
        await clerk.setActive({
          organization: invitation.publicOrganizationData.id,
        })
        await userInvitations.revalidate?.()
      } catch {
        toast.error("No pudimos aprobar la invitación. Intenta de nuevo.")
      } finally {
        setActingInvitationId(null)
      }
    })
  }

  function rejectInvitation(invitationId: string, organizationId: string) {
    startTransition(async () => {
      setActingInvitationId(invitationId)

      try {
        await rejectOrganizationInvitationAction({
          invitationId,
          organizationId,
        })
        await userInvitations.revalidate?.()
      } catch {
        toast.error("No pudimos rechazar la invitación. Intenta de nuevo.")
      } finally {
        setActingInvitationId(null)
      }
    })
  }

  return (
    <div className="relative">
      <Button
        aria-expanded={open}
        aria-label="Notificaciones de eventos"
        onClick={toggleOpen}
        size="icon-sm"
        type="button"
        variant="outline"
      >
        <BellIcon />
      </Button>
      {unreadCount > 0 ? (
        <span className="absolute -top-1 -right-1 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-medium text-primary-foreground">
          {unreadCount}
        </span>
      ) : null}
      {open ? (
        <div className="absolute top-10 right-0 z-40 grid w-80 gap-2 rounded-lg border bg-popover p-3 text-popover-foreground shadow-lg">
          <div className="flex items-center justify-between gap-3">
            <p className="font-medium">Notificaciones</p>
            <span className="text-xs text-muted-foreground">
              {isPending || !isLoaded
                ? "Cargando..."
                : `${notifications.length + invitations.length} activas`}
            </span>
          </div>
          {notifications.length === 0 && invitations.length === 0 ? (
            <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
              {hasFailed
                ? "No pudimos cargar tus notificaciones. Intenta de nuevo."
                : "No tienes notificaciones activas."}
            </p>
          ) : (
            <div className="grid max-h-80 gap-2 overflow-y-auto">
              {invitations.map((invitation) => (
                <div
                  className="grid gap-3 rounded-lg border p-3 text-sm"
                  key={invitation.id}
                >
                  <div className="grid gap-1">
                    <span className="font-medium">
                      Invitación a {invitation.publicOrganizationData.name}
                    </span>
                    <span className="text-muted-foreground">
                      Rol: {roleLabel(invitation.role)}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      disabled={actingInvitationId === invitation.id}
                      onClick={() => acceptInvitation(invitation.id)}
                      size="sm"
                      type="button"
                    >
                      <CheckIcon data-icon="inline-start" />
                      Aprobar
                    </Button>
                    <Button
                      disabled={actingInvitationId === invitation.id}
                      onClick={() =>
                        rejectInvitation(
                          invitation.id,
                          invitation.publicOrganizationData.id
                        )
                      }
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      <XIcon data-icon="inline-start" />
                      Rechazar
                    </Button>
                  </div>
                </div>
              ))}
              {notifications.map((notification) => (
                <Link
                  className="grid gap-1 rounded-lg border p-3 text-sm hover:bg-muted"
                  href={`/eventos/${notification.eventSlug}`}
                  key={notification.id}
                  onClick={() => setOpen(false)}
                >
                  <span className="font-medium">{notification.title}</span>
                  <span className="text-muted-foreground">
                    {notification.cafeName} ·{" "}
                    {formatDate(notification.startsAt)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
  )
}

function roleLabel(role: string) {
  if (role === "org:member") {
    return "Colaborador"
  }

  if (role === "org:admin") {
    return "Admin"
  }

  return role
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-CL", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value))
}
