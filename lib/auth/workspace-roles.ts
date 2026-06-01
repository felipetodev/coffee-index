import "server-only"

const cafeAdminRoles = new Set(["org:admin", "org:cafe_admin"])
const eventCreatorRoles = new Set([
  "org:admin",
  "org:cafe_admin",
  "org:cafe_collaborator",
  "org:cafe_events:create",
])
const eventManagerRoles = new Set([
  "org:admin",
  "org:cafe_admin",
  "org:cafe_events:approve",
])
const photoManagerRoles = new Set([
  "org:admin",
  "org:cafe_admin",
  "org:cafe_collaborator",
])

export function canManageWorkspaceProfileRole(role: string) {
  return cafeAdminRoles.has(role)
}

export function canCreateWorkspaceEventRole(role: string) {
  return eventCreatorRoles.has(role)
}

export function canEditWorkspaceEventRole(role: string) {
  return eventCreatorRoles.has(role)
}

export function canReplyAsWorkspaceRole(role: string) {
  return eventCreatorRoles.has(role)
}

export function canManageWorkspaceEventRole(role: string) {
  return eventManagerRoles.has(role)
}

export function canPublishWorkspaceEventRole(role: string) {
  return eventManagerRoles.has(role)
}

export function canManageWorkspacePhotosRole(role: string) {
  return photoManagerRoles.has(role)
}
