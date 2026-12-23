// Dibujos centrados en (0, 0), pensados para un café de radio 92.
const CREAM = "#F6E7CF"
const COFFEE = "#8A5128"

const HEART =
  "M0 62C-7 46-57 20-57-17C-57-42-38-54-21-54C-9-54-2-47 0-37C2-47 9-54 21-54C38-54 57-42 57-17C57 20 7 46 0 62Z"

function HeartShape({
  x = 0,
  y = 0,
  scale = 1,
  rotate = 0,
  fill = CREAM,
}: {
  x?: number
  y?: number
  scale?: number
  rotate?: number
  fill?: string
}) {
  return (
    <path
      d={HEART}
      fill={fill}
      transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}
    />
  )
}

/** Trazo final del barista: leche que baja por el centro y termina en punta. */
function Pull({ from, to }: { from: number; to: number }) {
  return (
    <path
      d={`M-4 ${from}C-3 ${(from + to) / 2}-2 ${to - 12} 0 ${to}C2 ${to - 12} 3 ${(from + to) / 2} 4 ${from}Z`}
      fill={CREAM}
    />
  )
}

/** Par de hojas que nacen del centro y se afinan hacia las puntas. */
function leaves(width: number, y: number, thickness: number) {
  const rise = width * 0.5
  const side = (sign: 1 | -1) =>
    `M0 ${y + 5}C${sign * width * 0.45} ${y - 1} ${sign * width * 0.85} ${y - rise * 0.5} ${sign * width} ${y - rise}C${sign * width * 0.98} ${y - rise - 5} ${sign * width * 0.9} ${y - rise - 5} ${sign * width * 0.84} ${y - rise}C${sign * width * 0.6} ${y - rise * 0.5 - thickness * 0.6} ${sign * width * 0.3} ${y - thickness} 0 ${y - thickness + 4}Z`
  return side(1) + side(-1)
}

function Heart() {
  return <HeartShape scale={1.08} />
}

function LayeredHeart() {
  return (
    <>
      <HeartShape scale={1.18} />
      <HeartShape fill={COFFEE} scale={0.96} y={-1} />
      <HeartShape scale={0.8} y={-2} />
      <HeartShape fill={COFFEE} scale={0.58} y={-3} />
      <HeartShape scale={0.42} y={-4} />
    </>
  )
}

function Tulip() {
  return (
    <>
      {[
        { width: 60, y: 30 },
        { width: 52, y: 4 },
        { width: 42, y: -20 },
      ].map(({ width, y }) => (
        <path
          d={`M0 ${y + 32}C${-width * 0.3} ${y + 22} ${-width} ${y + 14} ${-width} ${y - 14}C${-width} ${y - 22} ${-width * 0.86} ${y - 22} ${-width * 0.8} ${y - 14}C${-width * 0.62} ${y + 4} ${-width * 0.25} ${y + 4} 0 ${y + 13}C${width * 0.25} ${y + 4} ${width * 0.62} ${y + 4} ${width * 0.8} ${y - 14}C${width * 0.86} ${y - 22} ${width} ${y - 22} ${width} ${y - 14}C${width} ${y + 14} ${width * 0.3} ${y + 22} 0 ${y + 32}Z`}
          fill={CREAM}
          key={y}
        />
      ))}
      <HeartShape scale={0.48} y={-44} />
      <Pull from={40} to={78} />
    </>
  )
}

function Rosetta() {
  return (
    <>
      {[34, 50, 58, 54, 42].map((width, index) => (
        <path d={leaves(width, 54 - index * 20, 17)} fill={CREAM} key={width} />
      ))}
      <HeartShape scale={0.36} y={-52} />
      <Pull from={-44} to={80} />
    </>
  )
}

function HeartTrio() {
  return (
    <>
      <HeartShape rotate={-14} scale={0.66} x={-30} y={-20} />
      <HeartShape rotate={16} scale={0.54} x={36} y={-14} />
      <HeartShape rotate={4} scale={0.46} x={4} y={44} />
    </>
  )
}

function Swan() {
  return (
    <>
      {[
        "M-36 48C6 60 52 40 64-8C40 18 4 26-38 26Z",
        "M-36 28C6 30 40 10 48-28C28-6 2 6-28 8Z",
        "M-28 10C2 10 26-10 30-44C14-22-4-14-20-10Z",
      ].map((wing) => (
        <path
          d={wing}
          fill={CREAM}
          key={wing}
          stroke={COFFEE}
          strokeLinejoin="round"
          strokeWidth="4"
        />
      ))}
      <path
        d="M36 46C10 68-40 62-46 30C-50 8-24-4-26-26C-27-38-38-42-46-36"
        fill="none"
        stroke={CREAM}
        strokeLinecap="round"
        strokeWidth="11"
      />
      <path
        d="M-40-46C-52-48-60-38-68-26C-56-28-44-28-38-32Z"
        fill={CREAM}
        stroke={CREAM}
        strokeLinejoin="round"
        strokeWidth="3"
      />
    </>
  )
}

function Bear() {
  return (
    <>
      {[-1, 1].map((side) => (
        <g key={side}>
          <circle cx={side * 36} cy="-36" fill={CREAM} r="19" />
          <circle cx={side * 36} cy="-36" fill={COFFEE} r="9" />
        </g>
      ))}
      <ellipse cy="6" fill={CREAM} rx="56" ry="50" />
      {[-1, 1].map((side) => (
        <circle cx={side * 22} cy="-4" fill="#4E2A13" key={side} r="5.5" />
      ))}
      <ellipse cy="13" fill="#4E2A13" rx="8" ry="6" />
      <path
        d="M-13 26C-10 33-2 33 0 25C2 33 10 33 13 26"
        fill="none"
        stroke="#4E2A13"
        strokeLinecap="round"
        strokeWidth="3.5"
      />
    </>
  )
}

function Flower() {
  return (
    <>
      {[0, 72, 144, 216, 288].map((angle) => (
        <g key={angle} transform={`rotate(${angle})`}>
          <HeartShape scale={0.52} y={-42} />
        </g>
      ))}
      <circle fill={COFFEE} r="13" />
      <circle fill={CREAM} r="7" />
    </>
  )
}

export const lattes = [
  Heart,
  LayeredHeart,
  Tulip,
  Rosetta,
  HeartTrio,
  Swan,
  Bear,
  Flower,
]
