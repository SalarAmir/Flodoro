import { drawDuration, validateRange, type DurationRange } from "@/lib/timer"

export const MAX_PLAN_MINUTES = 720
export type Block = { kind: "focus" | "break"; minutes: number; label: string }

function whole(value: number, min: number, max: number) {
  return Number.isSafeInteger(value) && value >= min && value <= max
}

function summary(total: number, blocks: Block[]) {
  const focus = blocks.filter((block) => block.kind === "focus")
  const focusMinutes = focus.reduce((sum, block) => sum + block.minutes, 0)
  const breakMinutes = blocks
    .filter((block) => block.kind === "break")
    .reduce((sum, block) => sum + block.minutes, 0)
  return {
    blocks,
    sessions: focus.length,
    focusMinutes,
    breakMinutes,
    remaining: total - focusMinutes - breakMinutes,
  }
}

export function calculatePomodoros(
  total: number,
  focus: number,
  shortBreak: number,
  longEvery: number,
  longBreak: number
) {
  if (
    !whole(total, 1, MAX_PLAN_MINUTES) ||
    !whole(focus, 1, 240) ||
    !whole(shortBreak, 0, 60) ||
    !whole(longEvery, 0, 12) ||
    (longEvery !== 0 && !whole(longBreak, 1, 120))
  )
    return null

  const blocks: Block[] = []
  let elapsed = 0
  for (let index = 0; elapsed + focus <= total; index++) {
    blocks.push({ kind: "focus", minutes: focus, label: `Focus ${index + 1}` })
    elapsed += focus
    const longer = longEvery > 0 && (index + 1) % longEvery === 0
    const minutes = longer ? longBreak : shortBreak
    if (elapsed + minutes + focus > total) break
    if (minutes)
      blocks.push({
        kind: "break",
        minutes,
        label: longer ? "Long break" : "Break",
      })
    elapsed += minutes
  }
  return summary(total, blocks)
}

export function generateStudySchedule(
  total: number,
  subjects: number,
  range: DurationRange,
  rest: number,
  random: () => number,
  firstSubject = 0
) {
  if (
    !whole(total, 1, MAX_PLAN_MINUTES) ||
    !whole(subjects, 1, 12) ||
    !whole(rest, 0, 60) ||
    "error" in validateRange(range)
  )
    return null

  const blocks: Block[] = []
  let remaining = total
  for (let index = 0; remaining >= range.min; index++) {
    const minutes = drawDuration(
      { min: range.min, max: Math.min(range.max, remaining) },
      random
    )!
    const subject = 1 + ((index + firstSubject) % subjects)
    blocks.push({ kind: "focus", minutes, label: `Subject ${subject}` })
    remaining -= minutes
    if (remaining < rest + range.min) break
    if (rest) blocks.push({ kind: "break", minutes: rest, label: "Break" })
    remaining -= rest
  }
  return summary(total, blocks)
}

export function scheduleText(
  plan: NonNullable<ReturnType<typeof generateStudySchedule>>
) {
  const lines = timeline(plan.blocks).map(
    ({ start, end, minutes, label }) =>
      `${start}–${end} min · ${label} (${minutes} min)`
  )
  return [
    ...lines,
    `${plan.focusMinutes} min study · ${plan.breakMinutes} min breaks · ${plan.remaining} min spare`,
  ].join("\n")
}

export function timeline(blocks: readonly Block[]) {
  const timed: (Block & { start: number; end: number })[] = []
  let start = 0
  for (const block of blocks) {
    const end = start + block.minutes
    timed.push({ ...block, start, end })
    start = end
  }
  return timed
}
