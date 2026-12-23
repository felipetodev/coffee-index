import {
  AtSignIcon,
  Clock3Icon,
  GlobeIcon,
  MapPinIcon,
  PhoneIcon,
  SparklesIcon,
  TagsIcon,
  TextIcon,
  type LucideIcon,
} from "lucide-react"
import type { ComponentType } from "react"

import type {
  CafeProfile,
  CafeProfileValues,
} from "@/app/dashboard/[workspaceSlug]/perfil/cafe-profile"
import {
  ContactEditor,
  DescriptionEditor,
  FeaturesEditor,
  HoursEditor,
  LocationEditor,
  SocialEditor,
  TagsEditor,
  WebsiteEditor,
  type EditorProps,
} from "@/app/dashboard/[workspaceSlug]/perfil/profile-editors"
import { isLink, withProtocol } from "@/lib/links"

export type ProfileFieldId =
  | "descripcion"
  | "etiquetas"
  | "horario"
  | "ubicacion"
  | "caracteristicas"
  | "web"
  | "contacto"
  | "redes"

export type ProfileField = {
  id: ProfileFieldId
  icon: LucideIcon
  label: string
  help: string
  /** Shown instead of the value while it is empty. */
  add: string
  saved: string
  /** The only values this field reads and saves. */
  keys: (keyof CafeProfileValues)[]
  summary: (profile: CafeProfile) => string
  /** Empty, or filled in with something that does not help a visitor. */
  isMissing: (profile: CafeProfile) => boolean
  clean?: (profile: CafeProfile) => Partial<CafeProfileValues>
  validate?: (profile: CafeProfile) => string | null
  Editor: ComponentType<EditorProps>
}

const join = (values: string[]) => values.filter(Boolean).join(" · ")

export const profileFields: ProfileField[] = [
  {
    id: "horario",
    icon: Clock3Icon,
    label: "Horario",
    help: "Es lo primero que se revisa antes de salir de la casa.",
    add: "Agrega tu horario",
    saved: "Horario actualizado",
    keys: ["hoursText"],
    summary: (profile) => join(profile.hoursText.split("\n")),
    isMissing: (profile) =>
      !profile.hoursText.trim() ||
      /por confirmar|preguntar/i.test(profile.hoursText),
    Editor: HoursEditor,
  },
  {
    id: "caracteristicas",
    icon: SparklesIcon,
    label: "Qué ofreces",
    help: "Con esto te muestran los planes de la portada, como “Trabajar” o “Brunch”.",
    add: "Marca lo que ofreces",
    saved: "Lo que ofreces quedó actualizado",
    keys: ["features"],
    summary: (profile) => profile.features.join(", "),
    isMissing: (profile) => profile.features.length === 0,
    Editor: FeaturesEditor,
  },
  {
    id: "ubicacion",
    icon: MapPinIcon,
    label: "Dirección",
    help: "Usamos la dirección para el mapa y para mostrarte a quienes buscan cerca.",
    add: "Agrega tu dirección",
    saved: "Dirección actualizada",
    keys: ["addresses", "commune"],
    summary: (profile) => join([...profile.addresses, profile.commune]),
    isMissing: (profile) => profile.addresses.length === 0,
    clean: (profile) => ({
      addresses: profile.addresses.map((item) => item.trim()).filter(Boolean),
      commune: profile.commune.trim(),
    }),
    validate: (profile) =>
      !profile.addresses.some((address) => address.trim().length >= 5)
        ? "Escribe al menos una dirección."
        : profile.commune.trim().length < 2
          ? "Escribe la comuna."
          : null,
    Editor: LocationEditor,
  },
  {
    id: "descripcion",
    icon: TextIcon,
    label: "Descripción",
    help: "Dos o tres frases bastan. Puedes usar Markdown para listas, links y énfasis.",
    add: "Cuenta qué hace especial a tu café",
    saved: "Descripción actualizada",
    keys: ["description"],
    summary: (profile) => profile.description.replace(/\s+/g, " "),
    isMissing: (profile) => profile.description.trim().length < 20,
    validate: (profile) =>
      profile.description.trim().length < 2
        ? "Escribe una descripción antes de guardar."
        : null,
    Editor: DescriptionEditor,
  },
  {
    id: "etiquetas",
    icon: TagsIcon,
    label: "Etiquetas",
    help: "Aparecen arriba de tu nombre y ayudan a que te encuentren al buscar.",
    add: "Agrega etiquetas, como Barrio o Panadería",
    saved: "Etiquetas actualizadas",
    keys: ["tags"],
    summary: (profile) => profile.tags.join(", "),
    isMissing: (profile) => profile.tags.length === 0,
    Editor: TagsEditor,
  },
  {
    id: "web",
    icon: GlobeIcon,
    label: "Sitio web",
    help: "Lo mostramos como un botón en tu ficha.",
    add: "Agrega tu sitio web o carta",
    saved: "Links actualizados",
    keys: ["website", "otherSocial"],
    summary: (profile) =>
      join(
        [profile.website, profile.otherSocial].map((url) =>
          url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")
        )
      ),
    isMissing: (profile) => !profile.website && !profile.otherSocial,
    clean: (profile) => ({
      website: withProtocol(profile.website),
      otherSocial: withProtocol(profile.otherSocial),
    }),
    validate: (profile) =>
      !isLink(profile.website) ||
      !(profile.otherSocial.startsWith("@") || isLink(profile.otherSocial))
        ? "Revisa el link, por ejemplo: tucafe.cl"
        : null,
    Editor: WebsiteEditor,
  },
  {
    id: "contacto",
    icon: PhoneIcon,
    label: "Teléfono y email",
    help: "No se ven en tu ficha. El teléfono sí se comparte con Google.",
    add: "Agrega un teléfono o email",
    saved: "Contacto actualizado",
    keys: ["contactPhone", "contactEmail"],
    summary: (profile) => join([profile.contactPhone, profile.contactEmail]),
    isMissing: (profile) => !profile.contactPhone && !profile.contactEmail,
    clean: (profile) => ({
      contactPhone: profile.contactPhone.trim(),
      contactEmail: profile.contactEmail.trim(),
    }),
    validate: (profile) =>
      /^(\S+@\S+\.\S+)?$/.test(profile.contactEmail.trim())
        ? null
        : "Revisa el email, por ejemplo: hola@tucafe.cl",
    Editor: ContactEditor,
  },
  {
    id: "redes",
    icon: AtSignIcon,
    label: "TikTok y X",
    help: "Por ahora no se muestran en tu ficha.",
    add: "Agrega tu TikTok o X",
    saved: "Redes actualizadas",
    keys: ["tiktok", "x"],
    summary: (profile) => join([profile.tiktok, profile.x]),
    isMissing: (profile) => !profile.tiktok && !profile.x,
    Editor: SocialEditor,
  },
]

export function getProfileField(id: ProfileFieldId) {
  return profileFields.find((field) => field.id === id)!
}
