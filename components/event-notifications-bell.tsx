"use client"

import { useEffect, useState, useTransition } from "react"
import Link from "next/link"
import { BellIcon, CheckIcon, XIcon } from "lucide-react"
import { useClerk, useOrganizationList } from "@clerk/nextjs"

import {
  getEventNotificationsAction,
  markEventNotificationsReadAction,
  rejectOrganizationInvitationAction,
  syncAcceptedOrganizationInvitationAction,
} from "@/components/event-notifications-actions"
import type { EventNotificationViewModel } from "@/lib/data/events"
import { Button } from "@/components/ui/button"

export function EventNotificationsBell() {
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState<
    EventNotificationViewModel[]
  >([])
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
      setNotifications(await getEventNotificationsAction())
    })
  }, [])

  function toggleOpen() {
    const nextOpen = !open
    setOpen(nextOpen)

    if (!nextOpen) {
      return
    }

    startTransition(async () => {
      let nextNotifications = await getEventNotificationsAction()
      setNotifications(nextNotifications)

      const unreadIds = nextNotifications
        .filter((item) => !item.readAt)
        .map((item) => item.id)

      if (unreadIds.length > 0) {
        await markEventNotificationsReadAction(unreadIds)
        nextNotifications = nextNotifications.map((item) => ({
          ...item,
          readAt: item.readAt ?? new Date().toISOString(),
        }))
        setNotifications(nextNotifications)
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
      await invitation.accept()
      await syncAcceptedOrganizationInvitationAction(
        invitation.publicOrganizationData.id
      )
      await clerk.setActive({
        organization: invitation.publicOrganizationData.id,
      })
      await userInvitations.revalidate?.()
      setActingInvitationId(null)
    })
  }

  function rejectInvitation(invitationId: string, organizationId: string) {
    startTransition(async () => {
      setActingInvitationId(invitationId)
      await rejectOrganizationInvitationAction({
        invitationId,
        organizationId,
      })
      await userInvitations.revalidate?.()
      setActingInvitationId(null)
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
              No tienes notificaciones activas.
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
  if (role === "org:cafe_collaborator") {
    return "Colaborador"
  }

  if (role === "org:cafe_admin") {
    return "Cafe admin"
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
