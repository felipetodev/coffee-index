import { lattes } from "@/components/latte-art"
import { cn } from "@/lib/utils"

// Fondos con contraste suficiente para texto blanco encima.
const palettes = [
  { table: "#93442B", saucer: "#F3E9DC", cup: "#FFFDF8" }, // terracota
  { table: "#2C5244", saucer: "#E9B9A0", cup: "#FFF8F0" }, // bosque
  { table: "#8A5A12", saucer: "#2F3B45", cup: "#F7F1E6" }, // mostaza
  { table: "#2F4C70", saucer: "#F0C766", cup: "#FFFBF2" }, // azul
  { table: "#6E3049", saucer: "#F2CFC4", cup: "#FFF9F4" }, // ciruela
]

// Lienzo de 400 × 500: la taza deja libres la distancia (arriba) y el nombre.
const framings = [
  { x: 205, handle: -35, latte: -14 },
  { x: 285, handle: 145, latte: 16 },
  { x: 118, handle: 30, latte: -20 },
]

const beans = [
  { x: 48, y: 96, rotate: 30 },
  { x: 366, y: 356, rotate: -40 },
  { x: 34, y: 352, rotate: 75 },
  { x: 352, y: 92, rotate: 10 },
]

function hash(text: string) {
  let value = 2166136261
  for (const char of text) {
    value = Math.imul(value ^ char.codePointAt(0)!, 16777619)
  }
  // Mezcla final: sin esto, los bits bajos se repiten entre nombres parecidos.
  value ^= value >>> 15
  value = Math.imul(value, 2246822507)
  return (value ^ (value >>> 13)) >>> 0
}

export function CafeCupArt({
  seed,
  className,
}: {
  seed: string
  className?: string
}) {
  // El sufijo reparte bien los colores entre los locales sin fotos de hoy.
  const value = hash(`${seed}2323`)
  const palette = palettes[value % palettes.length]
  const framing = framings[Math.floor(value / 5) % framings.length]
  const Latte = lattes[Math.floor(value / 15) % lattes.length]
  const crema = `crema-${seed}`
  const fade = `fade-${seed}`

  return (
    <svg
      aria-hidden="true"
      className={cn("size-full", className)}
      preserveAspectRatio="xMidYMin slice"
      viewBox="0 0 400 500"
    >
      <defs>
        <radialGradient id={crema}>
          <stop offset="0" stopColor="#B4723B" />
          <stop offset="0.72" stopColor="#94592B" />
          <stop offset="1" stopColor="#5E3216" />
        </radialGradient>
        <linearGradient id={fade} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={palette.table} stopOpacity="0" />
          <stop offset="0.6" stopColor={palette.table} />
        </linearGradient>
      </defs>

      <rect fill={palette.table} height="500" width="400" />

      {beans.map((bean) => (
        <g
          key={bean.x}
          transform={`translate(${bean.x} ${bean.y}) rotate(${bean.rotate})`}
        >
          <ellipse cx="3" cy="5" fill="#000" opacity="0.2" rx="15" ry="11" />
          <ellipse fill="#4A2814" rx="15" ry="11" />
          <path
            d="M-14 0C-6-6 5 6 14 0"
            fill="none"
            stroke="#2A1509"
            strokeWidth="2.5"
          />
        </g>
      ))}

      <g transform={`translate(${framing.x} 226) scale(0.94)`}>
        <circle cx="10" cy="16" fill="#000" opacity="0.2" r="160" />
        <circle fill={palette.saucer} r="158" />
        <circle
          fill="none"
          r="138"
          stroke="#000"
          strokeOpacity="0.08"
          strokeWidth="3"
        />

        {/* Al pasar el mouse, la taza gira apenas sobre el platillo. */}
        <g className="transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-safe:group-hover/cafe-card:rotate-12">
          <g transform={`rotate(${framing.handle})`}>
            <circle cx="6" cy="10" fill="#000" opacity="0.16" r="108" />
            <rect
              fill={palette.cup}
              height="30"
              rx="15"
              width="62"
              x="88"
              y="-15"
            />
            <circle fill={palette.cup} r="106" />
            <circle fill="#000" opacity="0.1" r="96" />
            <circle fill={`url(#${crema})`} r="92" />
          </g>
          <g transform={`rotate(${framing.latte})`}>
            <Latte />
          </g>
        </g>
      </g>

      <rect fill={`url(#${fade})`} height="180" width="400" y="320" />
    </svg>
  )
}
