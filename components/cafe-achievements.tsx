import type { CafeAchievementViewModel } from "@/lib/data/achievements"

export function CafeAchievements({
  achievements,
}: {
  achievements: CafeAchievementViewModel[]
}) {
  if (achievements.length === 0) return null

  return (
    <ul aria-label="Logros" className="flex flex-wrap gap-x-5 gap-y-3">
      {achievements.map(({ key, name, description, level, spriteIndex }) => (
        <li className="flex items-center gap-3" key={key}>
          <span
            aria-hidden="true"
            className="size-16 shrink-0 rounded-full bg-[url('/achievements-sprite.png')] bg-[length:333px_auto] bg-no-repeat"
            style={{ backgroundPosition: spritePosition(spriteIndex) }}
          />
          <span className="flex flex-col text-sm">
            <span className="font-medium">
              {name}
              {level > 1 && ` x${level}`}
            </span>
            <span className="text-muted-foreground">{description}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

function spritePosition(spriteIndex: number) {
  const column = spriteIndex % 4
  const row = Math.floor(spriteIndex / 4)
  const cellSize = 333 / 4
  const cropInset = (cellSize - 64) / 2

  return `-${column * cellSize + cropInset}px -${row * cellSize + cropInset}px`
}
