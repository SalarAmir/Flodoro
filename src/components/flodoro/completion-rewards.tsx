import { useEffect } from "react"
import { Sparkles } from "lucide-react"
import { animate, useMotionValue, useTransform } from "motion/react"
import * as m from "motion/react-m"

import {
  BASE_FOCUS_XP,
  XP_PER_FOCUS_MINUTE,
  keepsakeFor,
  levelProgress,
  type CompletionReward,
} from "@/lib/rewards"
import { KeepsakeSeal, Meter, timing } from "./primitives"

function XpCounter({ xp, animated }: { xp: number; animated: boolean }) {
  const value = useMotionValue(animated ? 0 : xp)
  const display = useTransform(value, (latest) =>
    Math.round(latest).toLocaleString()
  )

  useEffect(() => {
    if (!animated) {
      value.set(xp)
      return
    }
    const playback = animate(value, xp, {
      duration: timing.reward,
      ease: "easeOut",
    })
    return () => playback.stop()
  }, [animated, value, xp])

  return (
    <p className="reward-xp">
      <span className="sr-only">Earned {xp.toLocaleString()} XP</span>
      <span aria-hidden="true">
        +<m.span>{display}</m.span> XP
      </span>
    </p>
  )
}

export function CompletionRewards({
  receipt,
  minutes,
  animated,
}: {
  receipt: CompletionReward
  minutes: number
  animated: boolean
}) {
  const previous = levelProgress(receipt.xpBefore)
  const level = levelProgress(receipt.xpBefore + receipt.xpGained)
  const leveledUp = level.level > previous.level
  const discoveries = receipt.unlockedIds.flatMap((id) => {
    const item = keepsakeFor(id)
    return item ? [item] : []
  })

  return (
    <section className="reward-receipt" aria-label="Focus rewards">
      <div className="reward-receipt-top">
        <XpCounter xp={receipt.xpGained} animated={animated} />
        <span className="reward-formula">
          {BASE_FOCUS_XP} base +{" "}
          {(minutes * XP_PER_FOCUS_MINUTE).toLocaleString()} for{" "}
          {minutes.toLocaleString()} focus minutes
        </span>
      </div>
      <div className="reward-level">
        <m.div
          className="reward-level-label"
          data-level-up={leveledUp}
          initial={
            animated && leveledUp ? { opacity: 0.7, scale: 0.96 } : false
          }
          animate={{ opacity: 1, scale: 1 }}
          transition={{
            duration: animated ? timing.reward : 0,
            ease: "easeOut",
          }}
        >
          {leveledUp && <Sparkles aria-hidden="true" />}
          <strong>
            Level {level.level}
            {leveledUp ? " reached" : ""}
          </strong>
        </m.div>
        <span className="reward-next-level">
          {level.toNext.toLocaleString()} XP to Level {level.level + 1}
        </span>
        <Meter
          label={"XP toward Level " + (level.level + 1)}
          value={level.earned}
          max={level.required}
          from={leveledUp ? 0 : previous.earned}
          reduceMotion={!animated}
        />
      </div>
      {discoveries.length > 0 && (
        <div className="reward-discoveries">
          <h2>
            {discoveries.length === 1
              ? "Keepsake discovered"
              : "Keepsakes discovered"}
          </h2>
          <ul>
            {discoveries.map((item, index) => (
              <m.li
                key={item.id}
                initial={
                  animated ? { opacity: 0.65, y: 4, scale: 0.96 } : false
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  duration: animated ? timing.reward : 0,
                  delay: animated ? Math.min(index, 2) * 0.06 : 0,
                  ease: "easeOut",
                }}
              >
                <KeepsakeSeal keepsake={item} />
                {item.name}
              </m.li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
