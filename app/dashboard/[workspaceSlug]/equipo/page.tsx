import Image from "next/image"
import { notFound } from "next/navigation"
import {
  MailIcon,
  Trash2Icon,
  UserPlusIcon,
  UsersIcon,
  XIcon,
} from "lucide-react"

import {
  cancelWorkspaceInvitationAction,
  inviteWorkspaceCollaboratorAction,
  removeWorkspaceMemberAction,
} from "@/app/dashboard/[workspaceSlug]/equipo/actions"
import {
  getWorkspaceTeamData,
  type WorkspaceTeamData,
} from "@/app/dashboard/[workspaceSlug]/equipo/data"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"

export const dynamic = "force-dynamic"
export const revalidate = 0

export default async function WorkspaceTeamPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>
}) {
  const { workspaceSlug } = await params
  const data = await getWorkspaceTeamData(workspaceSlug)

  if (!data) {
    notFound()
  }

  return (
    <section className="grid gap-5">
      <div>
        <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <UsersIcon />
          Equipo
        </p>
        <h2 className="mt-1 text-2xl font-medium tracking-tight">
          {data.workspace.name}
        </h2>
      </div>

      {data.team ? (
        <Team
          canManageTeam={data.canManageTeam}
          team={data.team}
          workspace={data.workspace}
        />
      ) : (
        <div
          className="flex flex-col gap-1 rounded-2xl border border-dashed p-6"
          role="status"
        >
          <p className="font-medium">No pudimos cargar el equipo</p>
          <p className="text-sm text-muted-foreground">
            Intenta de nuevo en unos minutos. Mientras tanto, puedes seguir
            editando tu cafetería y tus eventos.
          </p>
        </div>
      )}
    </section>
  )
}

function Team({
  canManageTeam,
  team,
  workspace,
}: {
  canManageTeam: boolean
  team: NonNullable<WorkspaceTeamData["team"]>
  workspace: WorkspaceTeamData["workspace"]
}) {
  return (
    <>
      <Card className="rounded-lg">
        <CardHeader>
          <CardTitle>Invitar miembros</CardTitle>
          <CardDescription>
            Las invitaciones se envían con el rol de colaborador
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            action={inviteWorkspaceCollaboratorAction}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <input name="workspaceSlug" type="hidden" value={workspace.slug} />
            <Input
              aria-label="Email del colaborador"
              disabled={!canManageTeam}
              name="emailAddress"
              placeholder="colaborador@email.cl"
              type="email"
              required
            />
            <Button
              className="w-full sm:w-fit"
              disabled={!canManageTeam}
              type="submit"
            >
              <UserPlusIcon data-icon="inline-start" />
              Invitar
            </Button>
          </form>
          {!canManageTeam && (
            <p className="mt-3 text-sm text-muted-foreground">
              Solo el cafe admin de {workspace.name} puede enviar invitaciones y
              remover miembros
            </p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-3">
        <h3 className="text-base font-medium">Miembros</h3>
        <div className="grid gap-3">
          {team.members.map((member) => (
            <Card key={member.id} className="rounded-lg" size="sm">
              <CardHeader className="grid-cols-[1fr_auto] items-center">
                <div className="flex min-w-0 items-center gap-3">
                  <Image
                    alt=""
                    className="size-10 rounded-full bg-muted object-cover"
                    height={40}
                    src={member.imageUrl}
                    unoptimized
                    width={40}
                  />
                  <div className="min-w-0">
                    <CardTitle className="truncate">{member.name}</CardTitle>
                    <CardDescription className="truncate">
                      {member.identifier}
                    </CardDescription>
                  </div>
                </div>
                <CardAction className="my-auto flex items-center gap-2">
                  <Badge variant={member.roleBadgeVariant}>
                    {member.roleLabel}
                  </Badge>
                  {canManageTeam ? (
                    <form action={removeWorkspaceMemberAction}>
                      <input
                        name="workspaceSlug"
                        type="hidden"
                        value={workspace.slug}
                      />
                      <input
                        name="userId"
                        type="hidden"
                        value={member.userId}
                      />
                      <Button
                        aria-label={`Eliminar a ${member.name}`}
                        disabled={!canManageTeam}
                        size="icon-sm"
                        type="submit"
                        variant="ghost"
                      >
                        <Trash2Icon className="size-3.5" />
                      </Button>
                    </form>
                  ) : null}
                </CardAction>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>

      {team.invitations.length > 0 && (
        <div className="grid gap-3">
          <h3 className="text-base font-medium">Invitaciones pendientes</h3>
          <div className="grid gap-3">
            {team.invitations.map((invitation) => (
              <Card key={invitation.id} className="rounded-lg" size="sm">
                <CardHeader className="grid-cols-[1fr_auto] items-center">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="grid size-10 place-items-center rounded-full bg-muted text-muted-foreground">
                      <MailIcon className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <CardTitle className="truncate">
                        {invitation.emailAddress}
                      </CardTitle>
                      <CardDescription>{invitation.status}</CardDescription>
                    </div>
                  </div>
                  <CardAction className="flex items-center gap-2">
                    <Badge variant="secondary">{invitation.roleLabel}</Badge>
                    <form action={cancelWorkspaceInvitationAction}>
                      <input
                        name="workspaceSlug"
                        type="hidden"
                        value={workspace.slug}
                      />
                      <input
                        name="invitationId"
                        type="hidden"
                        value={invitation.id}
                      />
                      <Button
                        aria-label={`Cancelar invitación a ${invitation.emailAddress}`}
                        disabled={!canManageTeam}
                        size="icon-sm"
                        type="submit"
                        variant="ghost"
                      >
                        <XIcon className="size-3.5" />
                      </Button>
                    </form>
                  </CardAction>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
