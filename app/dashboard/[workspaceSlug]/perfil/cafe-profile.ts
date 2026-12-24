import type { WorkspacePhoto } from "@/app/dashboard/[workspaceSlug]/fotos/data"
import type { WorkspaceProfileData } from "@/app/dashboard/[workspaceSlug]/perfil/data"
import { toSearchEntry } from "@/lib/cafe-search"
import { slugify } from "@/lib/slug"
import type { CafeViewModel } from "@/lib/types"

export type CafeProfile = WorkspaceProfileData["cafe"]

/** What the owner can change here; name and Instagram go through support. */
export type CafeProfileValues = Omit<
  CafeProfile,
  "id" | "slug" | "name" | "instagram" | "verificationStatus"
>

/** The cafe as the public catalog would show it. */
export function toCafeViewModel(
  profile: CafeProfile,
  photos: WorkspacePhoto[] = []
): CafeViewModel {
  return {
    id: profile.id,
    slug: profile.slug,
    name: profile.name,
    instagram: profile.instagram,
    commune: profile.commune,
    addresses: profile.addresses,
    locations: [],
    description: profile.description,
    features: profile.features.map((label) => ({
      slug: slugify(label),
      label,
    })),
    tags: profile.tags,
    imagePlaceholders: photos.map((photo) => ({
      label: photo.alt,
      src: photo.url,
    })),
    verificationStatus: profile.verificationStatus,
    status: "published",
  }
}

/** Plans on the home page that list this cafe. */
export function getProfilePlans(profile: CafeProfile) {
  return toSearchEntry(toCafeViewModel(profile)).plans
}
