import { MAX_MINUTES, type TimerState } from "./timer"
import { restAward, SPECIAL_REST, type RestAward } from "./rest"

export const BASE_FOCUS_XP = 10
export const XP_PER_FOCUS_MINUTE = 1

export const keepsakes = [
  {
    id: "leaf",
    name: "Pressed Fern",
    tone: "fern",
    milestone: { kind: "sessions", value: 1 },
  },
  {
    id: "lantern",
    name: "Brass Lantern",
    tone: "brass",
    milestone: { kind: "xp", value: 100 },
  },
  {
    id: "prism",
    name: "Window Prism",
    tone: "sunlit",
    milestone: { kind: "sessions", value: 3 },
  },
  {
    id: "compass",
    name: "Pocket Compass",
    tone: "clay",
    milestone: { kind: "xp", value: 250 },
  },
  {
    id: "pennant",
    name: "Harbor Pennant",
    tone: "tidal",
    milestone: { kind: "sessions", value: 7 },
  },
] as const

export type Keepsake = (typeof keepsakes)[number]
export type KeepsakeId = Keepsake["id"]
export const RECENT_AWARD_LIMIT = 100

export type Progression = Readonly<{
  focusMinutes: number
  completedSessions: number
  awardedSessionIds: readonly string[]
  unlockedIds: readonly KeepsakeId[]
  equippedId: KeepsakeId | null
}>

export type CompletionReward = Readonly<{
  sessionId: string
  xpBefore: number
  xpGained: number
  unlockedIds: readonly KeepsakeId[]
  rest?: RestAward
  credits?: Readonly<{ earned: number; unlocked: boolean }>
}>

export const initialProgression: Progression = {
  focusMinutes: 0,
  completedSessions: 0,
  awardedSessionIds: [],
  unlockedIds: [],
  equippedId: null,
}

export function keepsakeFor(id: unknown): Keepsake | undefined {
  return keepsakes.find((item) => item.id === id)
}

export function xpForFocus(minutes: number): number {
  return Number.isSafeInteger(minutes) && minutes > 0 && minutes <= MAX_MINUTES
    ? BASE_FOCUS_XP + minutes * XP_PER_FOCUS_MINUTE
    : 0
}

export function totalXp(progression: Progression): number {
  return (
    progression.completedSessions * BASE_FOCUS_XP +
    progression.focusMinutes * XP_PER_FOCUS_MINUTE
  )
}

export function xpForLevel(level: number): number {
  // The sum of the first n costs (100, 150, 200, ...) is 25n(n + 3).
  const completedBands = level - 1
  return 25 * completedBands * (completedBands + 3)
}

export function levelProgress(xp: number) {
  const estimate = 1 + Math.floor((Math.sqrt(9 + (xp * 4) / 25) - 3) / 2)
  // Correct rounding around very large exact thresholds.
  const level =
    xp < xpForLevel(estimate)
      ? estimate - 1
      : xp >= xpForLevel(estimate + 1)
        ? estimate + 1
        : estimate
  const start = xpForLevel(level)
  const target = xpForLevel(level + 1)
  return {
    level,
    earned: xp - start,
    required: target - start,
    toNext: target - xp,
  }
}

function eligibleKeepsakes(progression: Progression) {
  const xp = totalXp(progression)
  return keepsakes.filter(
    ({ milestone }) =>
      milestone.value <=
      (milestone.kind === "xp" ? xp : progression.completedSessions)
  )
}

export function unlockDescription({ milestone }: Keepsake): string {
  if (milestone.kind === "xp") return milestone.value + " total XP"
  return milestone.value === 1
    ? "First completed focus session"
    : milestone.value + " completed focus sessions"
}

export function awardCompletion(
  progression: Progression,
  timer: TimerState
): { progression: Progression; receipt: CompletionReward | null } {
  if (
    timer.status !== "completed" ||
    timer.outcome !== "elapsed" ||
    timer.session.kind !== "work" ||
    progression.awardedSessionIds.includes(timer.session.id)
  ) {
    return { progression, receipt: null }
  }
  const { id, minutes } = timer.session
  const xpBefore = totalXp(progression)
  const xpGained = xpForFocus(minutes)
  if (!xpGained || !Number.isSafeInteger(xpBefore + xpGained)) {
    return { progression, receipt: null }
  }

  const next = {
    ...progression,
    focusMinutes: progression.focusMinutes + minutes,
    completedSessions: progression.completedSessions + 1,
    awardedSessionIds: [...progression.awardedSessionIds, id].slice(
      -RECENT_AWARD_LIMIT
    ),
  }
  const unlockedIds = eligibleKeepsakes(next)
    .map((item) => item.id)
    .filter((id) => !progression.unlockedIds.includes(id))
  return {
    progression: {
      ...next,
      unlockedIds: [...progression.unlockedIds, ...unlockedIds],
    },
    receipt: { sessionId: id, xpBefore, xpGained, unlockedIds },
  }
}

export function equipKeepsake(progression: Progression, id: KeepsakeId | null) {
  if (
    id === progression.equippedId ||
    (id !== null && !progression.unlockedIds.includes(id))
  )
    return progression
  return { ...progression, equippedId: id }
}

function verifiedIds(value: unknown): string[] {
  return Array.isArray(value)
    ? [
        ...new Set(
          value.filter(
            (id): id is string => typeof id === "string" && id.length > 0
          )
        ),
      ]
    : []
}

export function restoreProgression(value: unknown): Progression {
  if (!value || typeof value !== "object") return initialProgression
  const raw = value as Partial<Record<keyof Progression, unknown>>
  const ids = verifiedIds(raw.awardedSessionIds)
  const count =
    raw.completedSessions === undefined ? ids.length : raw.completedSessions
  const minutes = raw.focusMinutes
  const earnedKeepsakes = verifiedIds(raw.unlockedIds)
  const valid =
    typeof minutes === "number" &&
    Number.isSafeInteger(minutes) &&
    typeof count === "number" &&
    Number.isSafeInteger(count) &&
    count >= ids.length &&
    minutes >= count &&
    minutes <= count * MAX_MINUTES &&
    Number.isSafeInteger(minutes * XP_PER_FOCUS_MINUTE + count * BASE_FOCUS_XP)
  const progression: Progression = {
    focusMinutes: valid ? minutes : 0,
    completedSessions: valid ? count : 0,
    awardedSessionIds: valid ? ids.slice(-RECENT_AWARD_LIMIT) : [],
    unlockedIds: keepsakes
      .filter((item) => earnedKeepsakes.includes(item.id))
      .map((item) => item.id),
    equippedId: null,
  }
  const unlockedIds = [
    ...new Set([
      ...progression.unlockedIds,
      ...eligibleKeepsakes(progression).map((item) => item.id),
    ]),
  ]
  const equippedId = keepsakeFor(raw.equippedId)?.id
  return {
    ...progression,
    unlockedIds,
    equippedId:
      equippedId && unlockedIds.includes(equippedId) ? equippedId : null,
  }
}

export function restoreReceipt(
  value: unknown,
  timer: TimerState,
  progression: Progression
): CompletionReward | null {
  if (
    !value ||
    typeof value !== "object" ||
    timer.status !== "completed" ||
    timer.outcome !== "elapsed" ||
    timer.session.kind !== "work"
  )
    return null
  const raw = value as Partial<Record<keyof CompletionReward, unknown>>
  const { session } = timer
  const xpGained = xpForFocus(session.minutes)
  if (
    raw.sessionId !== session.id ||
    raw.xpGained !== xpGained ||
    typeof raw.xpBefore !== "number" ||
    !Number.isSafeInteger(raw.xpBefore) ||
    raw.xpBefore < 0 ||
    raw.xpBefore + xpGained !== totalXp(progression) ||
    !progression.awardedSessionIds.includes(session.id)
  )
    return null
  const unlocked = verifiedIds(raw.unlockedIds)
  const savedRest = raw.rest as Partial<RestAward> | null
  const credits = raw.credits as Partial<
    NonNullable<CompletionReward["credits"]>
  > | null
  const creditAward =
    typeof credits?.earned === "number" &&
    Number.isSafeInteger(credits.earned) &&
    credits.earned >= 0 &&
    typeof credits.unlocked === "boolean"
      ? { earned: credits.earned, unlocked: credits.unlocked }
      : undefined
  const rest =
    typeof savedRest?.before === "number" &&
    Number.isSafeInteger(savedRest.before) &&
    savedRest.before >= 0 &&
    savedRest.before < SPECIAL_REST.pointsPerToken
      ? restAward(savedRest.before, session.minutes)
      : null
  return {
    sessionId: session.id,
    xpBefore: raw.xpBefore,
    xpGained,
    unlockedIds: progression.unlockedIds.filter((id) => unlocked.includes(id)),
    ...(creditAward && { credits: creditAward }),
    ...(rest &&
    rest.earned === savedRest?.earned &&
    rest.points === savedRest?.points &&
    rest.tokens === savedRest?.tokens
      ? { rest }
      : {}),
  }
}
