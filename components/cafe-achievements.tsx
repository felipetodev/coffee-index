import { AwardIcon } from "lucide-react"

import type { CafeAchievementViewModel } from "@/lib/data/achievements"
import { cn } from "@/lib/utils"

export function CafeAchievements({
  achievements,
  className,
}: {
  achievements: CafeAchievementViewModel[]
  className?: string
}) {
  if (achievements.length === 0) {
    return null
  }

  return (
    <section
      aria-labelledby="cafe-achievements-title"
      className={cn("min-w-0", className)}
    >
      <div className="flex items-center gap-2">
        <AwardIcon className="size-4 text-amber-600 dark:text-amber-400" />
        <h2 id="cafe-achievements-title" className="text-sm font-medium">
          Logros
        </h2>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {achievements.map((achievement) => (
          <AchievementBadge achievement={achievement} key={achievement.key} />
        ))}
      </div>
    </section>
  )
}

function AchievementBadge({
  achievement,
}: {
  achievement: CafeAchievementViewModel
}) {
  return (
    <div
      className="group relative size-16 shrink-0 overflow-hidden rounded-full"
      title={`${achievement.name}: ${achievement.description}`}
    >
      <div
        aria-hidden="true"
        className="size-16 bg-[url('/achievements-sprite.png')] bg-[length:333px_auto] bg-no-repeat"
        style={{ backgroundPosition: spritePosition(achievement.spriteIndex) }}
      />
      <span className="sr-only">
        {achievement.name}. {achievement.description}.
      </span>
      {achievement.level > 1 ? (
        <span className="absolute right-0 bottom-0 rounded-full bg-foreground px-1.5 py-0.5 text-[0.625rem] leading-none font-semibold text-background shadow-sm ring-2 ring-card">
          x{achievement.level}
        </span>
      ) : null}
    </div>
  )
}

function spritePosition(spriteIndex: number) {
  const column = spriteIndex % 4
  const row = Math.floor(spriteIndex / 4)
  const cellSize = 333 / 4
  const cropInset = (cellSize - 64) / 2

  return `-${column * cellSize + cropInset}px -${row * cellSize + cropInset}px`
}
