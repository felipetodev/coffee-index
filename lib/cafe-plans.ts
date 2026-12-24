import {
  BookOpenIcon,
  CroissantIcon,
  DogIcon,
  EggFriedIcon,
  FlameIcon,
  LaptopIcon,
  SunIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react"

export type CafePlanId =
  | "trabajar"
  | "brunch"
  | "dulce"
  | "tranquilo"
  | "juntarse"
  | "afuera"
  | "perro"
  | "tostadores"

export type CafePlan = {
  id: CafePlanId
  label: string
  /** Completes "11 cafés para…". */
  phrase: string
  icon: LucideIcon
  /** Table color while the plan is selected; white text sits on top. */
  color: string
  /** Feature slugs (`features` table) that qualify a cafe for the plan. */
  slugs: string[]
  /** Tested against tags and description, lowercase and without accents. */
  text: RegExp
}

// Groups the feature tags into occasions people actually search for. The text
// pattern covers cafes that have not filled in their features yet.
export const cafePlans: CafePlan[] = [
  {
    id: "trabajar",
    label: "Trabajar",
    phrase: "trabajar",
    icon: LaptopIcon,
    color: "#2F4C70",
    slugs: [
      "laptop-friendly",
      "para-cowork",
      "work-friendly",
      "wifi",
      "enchufes",
      "usb",
    ],
    text: /co-?work|work-friendly|notebook/,
  },
  {
    id: "brunch",
    label: "Brunch",
    phrase: "hacer brunch",
    icon: EggFriedIcon,
    color: "#8A5A12",
    slugs: ["brunch"],
    text: /brunch|desayun|tostadas/,
  },
  {
    id: "dulce",
    label: "Algo dulce",
    phrase: "comer algo dulce",
    icon: CroissantIcon,
    color: "#93442B",
    slugs: ["pasteleria"],
    text: /pasteler|reposter|croissant|hojaldre|hecho en casa que/,
  },
  {
    id: "tranquilo",
    label: "Leer tranquilo",
    phrase: "leer tranquilo",
    icon: BookOpenIcon,
    color: "#2C5244",
    slugs: ["silencioso"],
    text: /libreria|bibliotec|revistas|leer|silencio|tranquil|descansar/,
  },
  {
    id: "juntarse",
    label: "Juntarse",
    phrase: "juntarme con amigos",
    icon: UsersIcon,
    color: "#6E3049",
    slugs: ["grupos", "coffee-partys"],
    text: /social club|reuniones|conversar/,
  },
  {
    id: "afuera",
    label: "Al aire libre",
    phrase: "sentarme afuera",
    icon: SunIcon,
    color: "#A0521D",
    slugs: ["terraza", "terraza-vereda", "terraza-al-aire-libre"],
    text: /terraza|patio interior|vereda/,
  },
  {
    id: "perro",
    label: "Con mi perro",
    phrase: "ir con mi perro",
    icon: DogIcon,
    color: "#5B4636",
    slugs: ["pet-friendly"],
    text: /pet friendly/,
  },
  {
    id: "tostadores",
    label: "Tostadores",
    phrase: "conocer tostadores",
    icon: FlameIcon,
    color: "#3D3A56",
    slugs: ["tostaduria"],
    text: /roasters|tostaduria,|tostaduria y|tostando|para tostar|el tueste/,
  },
]

export function getCafePlan(id: CafePlanId) {
  return cafePlans.find((plan) => plan.id === id)!
}
