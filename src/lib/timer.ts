export const MINUTE_MS = 60_000
export const STEP_MINUTES = 5
export const DEFAULT_RANGE = { min: 25, max: 55 } as const
export const BREAK_MINUTES = [5, 10, 15] as const

// Leave room for any timestamp representable by a JavaScript Date.
export const MAX_MINUTES = Math.floor(
  (Number.MAX_SAFE_INTEGER - 8_640_000_000_000_000) / MINUTE_MS
)

export type DurationRange = Readonly<{ min: number; max: number }>
export type PauseMode = "pausable" | "unpausable"
export type BreakMinutes = (typeof BREAK_MINUTES)[number]
export type TimerPreferences = Readonly<{
  customRange: DurationRange | null
  mode: PauseMode
}>

export type WorkDetails = Readonly<{
  task: string
  missionId: string
  sceneId: string
  keepsakeId?: string
}>

export type Session = Readonly<{ id: string }> &
  (
    | (Readonly<{ kind: "work"; minutes: number; mode: PauseMode }> &
        WorkDetails)
    | Readonly<{
        kind: "break"
        minutes: BreakMinutes
        mode: "pausable"
        sceneId: string
      }>
  )

type Ready = Readonly<{ status: "ready"; minutes: number }>
type Running = Readonly<{
  status: "running"
  session: Session
  deadline: number
  runStartRemainingMs: number
}>
type Paused = Readonly<{
  status: "paused"
  session: Session & { mode: "pausable" }
  remainingMs: number
}>
type Completed = Readonly<{
  status: "completed"
  session: Session
  outcome: "elapsed" | "ended"
  finishedAt: number
}>

export type ActiveTimer = Running | Paused
export type TimerState =
  Readonly<{ status: "idle" }> | Ready | ActiveTimer | Completed
export type TimerData = Readonly<{
  preferences: TimerPreferences
  timer: TimerState
}>

export const idleTimer = { status: "idle" } as const
export const initialTimerData: TimerData = {
  preferences: { customRange: null, mode: "pausable" },
  timer: idleTimer,
}

export type TimerAction =
  | { type: "sync" | "prepare" | "reroll" }
  | { type: "set-range"; range: DurationRange | null }
  | { type: "set-mode"; mode: PauseMode }
  | {
      type: "start-work"
      minutes: number
      mode: PauseMode
      range: DurationRange
      details: WorkDetails
    }
  | {
      type: "start-break"
      minutes: BreakMinutes
      sceneId: string
      resultId?: string
    }
  | { type: "pause" | "resume" | "reset" | "end"; sessionId: string }
  | { type: "acknowledge"; sessionId: string; prepareNext?: boolean }

export type TimerInputs = {
  now: number
  random: () => number
  newId: () => string
}

export function workRange(preferences: TimerPreferences) {
  return preferences.customRange ?? DEFAULT_RANGE
}

export function sameRange(first: DurationRange, second: DurationRange) {
  return first.min === second.min && first.max === second.max
}

export function isPauseMode(value: unknown): value is PauseMode {
  return value === "pausable" || value === "unpausable"
}

export function isWorkMinutes(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value > 0 &&
    value <= MAX_MINUTES &&
    value % STEP_MINUTES === 0
  )
}

export function isBreakMinutes(value: unknown): value is BreakMinutes {
  return BREAK_MINUTES.some((minutes) => minutes === value)
}

export function validateRange({ min, max }: DurationRange) {
  if (
    !Number.isSafeInteger(min) ||
    !Number.isSafeInteger(max) ||
    min <= 0 ||
    max <= 0
  ) {
    return { error: "Enter positive whole minutes for both bounds." } as const
  }
  if (max < min)
    return { error: "The maximum must be at least the minimum." } as const
  if (max > MAX_MINUTES)
    return { error: "Enter a shorter maximum duration." } as const

  const first = Math.ceil(min / STEP_MINUTES)
  const count = Math.floor(max / STEP_MINUTES) - first + 1
  if (count < 2)
    return {
      error: "Include at least two five-minute options, such as 15–25.",
    } as const
  return { first, count } as const
}

export function drawDuration(
  range: DurationRange,
  random: () => number,
  except?: number
) {
  const options = validateRange(range)
  if ("error" in options) return null

  const excludedSlot =
    isWorkMinutes(except) && except >= range.min && except <= range.max
      ? except / STEP_MINUTES - options.first
      : null
  const count = excludedSlot === null ? options.count : options.count - 1
  // The injected source follows Math.random's [0, 1) contract.
  const slot = Math.floor(random() * count)
  const index = excludedSlot !== null && slot >= excludedSlot ? slot + 1 : slot
  return (options.first + index) * STEP_MINUTES
}

export function remainingTime(timer: ActiveTimer, now: number) {
  if (timer.status === "paused") return timer.remainingMs
  return Math.max(0, Math.min(timer.runStartRemainingMs, timer.deadline - now))
}

export function countdownParts(remainingMs: number) {
  const wholeSeconds = Math.ceil(remainingMs / 1000)
  const hours = Math.floor(wholeSeconds / 3600)
  const minutes = Math.floor(wholeSeconds / 60) % 60
  const seconds = wholeSeconds % 60
  const length =
    String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0")
  return {
    text: hours > 0 ? hours + ":" + length : length,
    hours,
    minutes,
    seconds,
  }
}

function running(
  session: Session,
  now: number,
  remainingMs = session.minutes * MINUTE_MS
): Running {
  return {
    status: "running",
    session,
    deadline: now + remainingMs,
    runStartRemainingMs: remainingMs,
  }
}

function resolveDeadline(timer: TimerState, now: number): TimerState {
  if (timer.status !== "running" || now < timer.deadline) return timer
  return {
    status: "completed",
    session: timer.session,
    outcome: "elapsed",
    finishedAt: timer.deadline,
  }
}

function prepare(
  preferences: TimerPreferences,
  random: () => number,
  except?: number
): Ready | typeof idleTimer {
  const minutes = drawDuration(workRange(preferences), random, except)
  return minutes === null ? idleTimer : { status: "ready", minutes }
}

export function timerReducer(
  data: TimerData,
  action: TimerAction,
  { now, random, newId }: TimerInputs
): TimerData {
  const timer = resolveDeadline(data.timer, now)
  const current = timer === data.timer ? data : { ...data, timer }
  const { preferences } = current
  const inLobby = timer.status === "idle" || timer.status === "ready"

  switch (action.type) {
    case "sync":
      return current
    case "prepare":
      return timer.status === "idle"
        ? { preferences, timer: prepare(preferences, random) }
        : current
    case "reroll":
      return timer.status === "ready"
        ? { preferences, timer: prepare(preferences, random, timer.minutes) }
        : current
    case "set-range": {
      if (!inLobby || (action.range && "error" in validateRange(action.range)))
        return current
      const oldRange = preferences.customRange
      const range = action.range
      if (
        (!range && !oldRange) ||
        (range && oldRange && sameRange(range, oldRange))
      )
        return current
      const nextPreferences = { ...preferences, customRange: range }
      const needsNewDraw =
        timer.status === "ready" &&
        !sameRange(workRange(preferences), workRange(nextPreferences))
      return {
        preferences: nextPreferences,
        timer: needsNewDraw ? prepare(nextPreferences, random) : timer,
      }
    }
    case "set-mode":
      return inLobby && preferences.mode !== action.mode
        ? { ...current, preferences: { ...preferences, mode: action.mode } }
        : current
    case "start-work":
      if (
        timer.status !== "ready" ||
        timer.minutes !== action.minutes ||
        preferences.mode !== action.mode ||
        !sameRange(workRange(preferences), action.range)
      )
        return current
      return {
        preferences,
        timer: running(
          {
            ...action.details,
            id: newId(),
            kind: "work",
            minutes: timer.minutes,
            mode: preferences.mode,
          },
          now
        ),
      }
    case "start-break": {
      const fromResult =
        timer.status === "completed" &&
        timer.session.id === action.resultId &&
        timer.session.kind === "work" &&
        timer.outcome === "elapsed"
      if (
        !isBreakMinutes(action.minutes) ||
        (!fromResult && !(inLobby && action.resultId === undefined))
      )
        return current
      return {
        preferences,
        timer: running(
          {
            id: newId(),
            kind: "break",
            minutes: action.minutes,
            mode: "pausable",
            sceneId: action.sceneId,
          },
          now
        ),
      }
    }
    case "acknowledge":
      return timer.status === "completed" &&
        timer.session.id === action.sessionId
        ? {
            preferences,
            timer: action.prepareNext
              ? prepare(preferences, random)
              : idleTimer,
          }
        : current
    case "pause":
    case "resume":
    case "reset":
    case "end":
      if (
        (timer.status !== "running" && timer.status !== "paused") ||
        timer.session.id !== action.sessionId
      )
        return current
      if (action.type === "end") {
        return {
          preferences,
          timer: {
            status: "completed",
            session: timer.session,
            outcome: "ended",
            finishedAt: now,
          },
        }
      }
      if (timer.session.mode !== "pausable") return current
      if (action.type === "resume" && timer.status === "paused") {
        return {
          preferences,
          timer: running(timer.session, now, timer.remainingMs),
        }
      }
      if (
        action.type === "reset" ||
        (action.type === "pause" && timer.status === "running")
      ) {
        return {
          preferences,
          timer: {
            status: "paused",
            session: { ...timer.session, mode: "pausable" },
            remainingMs:
              action.type === "reset"
                ? timer.session.minutes * MINUTE_MS
                : remainingTime(timer, now),
          },
        }
      }
      return current
  }
}
