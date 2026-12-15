import { workRange, type DurationRange, type TimerData } from "./timer"

export const durationRevealMs = 1080

// Tie an animation to the ready draft so changes from another tab settle it.
export function readyDurationKey({ timer, preferences }: TimerData) {
  if (timer.status !== "ready") return null
  const { min, max } = workRange(preferences)
  return JSON.stringify([
    min,
    max,
    timer.minutes,
    timer.discovery?.missionId,
    timer.discovery?.sceneId,
  ])
}

const glimpses = [
  { at: 150, fraction: 0.62 },
  { at: 230, fraction: 0.17 },
  { at: 310, fraction: 0.86 },
  { at: 400, fraction: 0.36 },
  { at: 500, fraction: 0.72 },
  { at: 620, fraction: 0.28 },
  { at: 760, fraction: 0.53 },
] as const

export function durationPreviewFrames(range: DurationRange, minutes: number) {
  const revealAt = 940
  const span = range.max - range.min
  return [
    { at: 0, until: glimpses[0].at, label: "–" },
    ...glimpses.map(({ at, fraction }, index) => ({
      at,
      until: glimpses[index + 1]?.at ?? revealAt,
      label: String(range.min + Math.round(span * fraction)),
    })),
    { at: revealAt, until: durationRevealMs, label: String(minutes) },
  ]
}
