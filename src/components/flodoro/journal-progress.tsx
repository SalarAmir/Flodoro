import * as m from "motion/react-m"

import type { progressDays } from "@/lib/progress-days"
import { levelProgress } from "@/lib/rewards"
import { LevelBadge, Meter } from "./primitives"

export function JournalLevel({
  xp,
  reduceMotion,
  animateOnView,
}: {
  xp: number
  reduceMotion: boolean
  animateOnView?: boolean
}) {
  const { level, earned, required } = levelProgress(xp)
  const target = level + 1
  return (
    <section className="journal-profile" aria-label="Level and XP">
      <LevelBadge xp={xp} />
      <div className="journal-level">
        <div>
          <strong>Journey to Level {target}</strong>
          <span>
            {earned.toLocaleString()} / {required.toLocaleString()} XP
          </span>
        </div>
        <Meter
          label={"XP toward Level " + target}
          value={earned}
          max={required}
          from={0}
          reduceMotion={reduceMotion}
          animateOnView={animateOnView}
        />
      </div>
    </section>
  )
}

export function WeeklyFocus({
  days,
  animateOnView = false,
}: {
  days: ReturnType<typeof progressDays>["days"]
  animateOnView?: boolean
}) {
  const peak = Math.max(1, ...days.map((day) => day.minutes))
  return (
    <>
      <h3 className="progress-days-heading">Last seven days</h3>
      <ul className="progress-days">
        {days.map((day, index) => (
          <li key={day.key}>
            <span>{day.label}</span>
            <m.meter
              aria-label={day.label + " completed focus minutes"}
              value={day.minutes}
              min={0}
              max={peak}
              initial={animateOnView ? { scaleX: 0 } : false}
              whileInView={animateOnView ? { scaleX: 1 } : undefined}
              viewport={animateOnView ? { once: true } : undefined}
              transition={
                animateOnView
                  ? { duration: 0.36, delay: index * 0.035, ease: "easeOut" }
                  : undefined
              }
            />
            <span>{day.minutes} min</span>
          </li>
        ))}
      </ul>
    </>
  )
}
