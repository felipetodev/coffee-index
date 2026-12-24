import { redirect } from "next/navigation"

/** Photos are edited with the rest of the cafe; this keeps old links working. */
export default async function WorkspacePhotosPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>
}) {
  const { workspaceSlug } = await params

  redirect(`/dashboard/${workspaceSlug}/perfil`)
}
