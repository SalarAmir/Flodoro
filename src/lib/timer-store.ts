import {
  MINUTE_MS,
  idleTimer,
  initialTimerData,
  isBreakMinutes,
  isPauseMode,
  isWorkMinutes,
  sameRange,
  timerReducer,
  validateRange,
  workRange,
  type Session,
  type TimerAction,
  type TimerData,
  type TimerState,
} from "./timer"

export const TIMER_STORAGE_KEY = "flodoro:timer"
const VERSION = 1

type TimerEnvironment = {
  read: () => string | null
  write: (value: string) => void
  withLock?: (work: () => void) => Promise<void>
  now: () => number
  random: () => number
  newId: () => string
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function timeValue(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0
}

function decodeSession(value: unknown): Session | null {
  if (
    !record(value) ||
    typeof value.id !== "string" ||
    !value.id ||
    typeof value.sceneId !== "string"
  )
    return null
  const { id, sceneId } = value
  if (
    value.kind === "break" &&
    isBreakMinutes(value.minutes) &&
    value.mode === "pausable"
  ) {
    return {
      kind: "break",
      id,
      minutes: value.minutes,
      mode: "pausable",
      sceneId,
    }
  }
  if (
    value.kind !== "work" ||
    !isWorkMinutes(value.minutes) ||
    !isPauseMode(value.mode) ||
    typeof value.task !== "string" ||
    typeof value.missionId !== "string"
  )
    return null
  return {
    kind: "work",
    id,
    sceneId,
    minutes: value.minutes,
    mode: value.mode,
    task: value.task,
    missionId: value.missionId,
    keepsakeId:
      typeof value.keepsakeId === "string" ? value.keepsakeId : undefined,
  }
}

function decodeTimer(value: unknown): TimerState {
  if (!record(value)) return idleTimer
  const session = decodeSession(value.session)
  if (!session) return idleTimer
  const durationMs = session.minutes * MINUTE_MS

  if (
    value.status === "running" &&
    timeValue(value.deadline) &&
    timeValue(value.runStartRemainingMs) &&
    value.runStartRemainingMs > 0 &&
    value.runStartRemainingMs <= durationMs &&
    value.deadline >= value.runStartRemainingMs
  ) {
    return {
      status: "running",
      session,
      deadline: value.deadline,
      runStartRemainingMs: value.runStartRemainingMs,
    }
  }
  if (
    value.status === "paused" &&
    session.mode === "pausable" &&
    timeValue(value.remainingMs) &&
    value.remainingMs > 0 &&
    value.remainingMs <= durationMs
  ) {
    return {
      status: "paused",
      session: { ...session, mode: "pausable" },
      remainingMs: value.remainingMs,
    }
  }
  if (
    value.status === "completed" &&
    timeValue(value.finishedAt) &&
    (value.outcome === "elapsed" || value.outcome === "ended")
  ) {
    return {
      status: "completed",
      session,
      outcome: value.outcome,
      finishedAt: value.finishedAt,
    }
  }
  return idleTimer
}

function decodeSnapshot(raw: string | null): TimerData {
  if (raw === null) return initialTimerData
  const parsed: unknown = JSON.parse(raw)
  if (!record(parsed) || parsed.version !== VERSION)
    throw new Error("Unsupported timer snapshot")

  const preferences = record(parsed.preferences) ? parsed.preferences : {}
  const mode = isPauseMode(preferences.mode) ? preferences.mode : "pausable"
  const range = preferences.customRange
  const bounds =
    record(range) &&
    typeof range.min === "number" &&
    typeof range.max === "number"
      ? { min: range.min, max: range.max }
      : null
  return {
    preferences: {
      mode,
      customRange:
        bounds && !("error" in validateRange(bounds)) ? bounds : null,
    },
    timer: decodeTimer(parsed.timer),
  }
}

function durableTimer(
  timer: TimerState
): Exclude<TimerState, { status: "ready" }> {
  return timer.status === "ready" ? idleTimer : timer
}

export function createTimerStore(environment: TimerEnvironment) {
  const { read, write, withLock, now, random, newId } = environment
  const listeners = new Set<() => void>()
  let canPersist = withLock !== undefined
  let lastRaw: string | null | undefined
  let lastSaved = initialTimerData
  let hasSaved = false

  function readSaved() {
    const raw = read()
    if (raw !== lastRaw) {
      lastSaved = decodeSnapshot(raw)
      lastRaw = raw
      if (raw !== null) hasSaved = true
    }
    return lastSaved
  }

  let initialData = initialTimerData
  try {
    initialData = readSaved()
  } catch {
    canPersist = false
  }

  function persistenceNotice() {
    if (canPersist) return null
    return hasSaved ? ("last-saved" as const) : ("temporary" as const)
  }

  let snapshot = { data: initialData, persistence: persistenceNotice() }

  function publish(data: TimerData) {
    const persistence = persistenceNotice()
    if (
      snapshot.data.timer === data.timer &&
      snapshot.data.preferences === data.preferences &&
      snapshot.persistence === persistence
    )
      return
    snapshot = { data, persistence }
    for (const listener of listeners) listener()
  }

  function inMemory(action: TimerAction) {
    publish(timerReducer(snapshot.data, action, { now: now(), random, newId }))
  }

  function transact(action: TimerAction) {
    if (!canPersist) return inMemory(action)

    let latest: TimerData
    try {
      latest = readSaved()
    } catch {
      canPersist = false
      return inMemory(action)
    }

    const inputs = { now: now(), random, newId }
    const local = snapshot.data
    const hasDraft =
      latest.timer.status === "idle" && local.timer.status === "ready"
    const staleDraft =
      hasDraft &&
      !sameRange(workRange(latest.preferences), workRange(local.preferences))
    const base =
      hasDraft && !staleDraft ? { ...latest, timer: local.timer } : latest
    let next = timerReducer(base, action, inputs)
    // A different tab saved a range. Reveal its draw before allowing a Start with it.
    if (staleDraft && next.timer.status === "idle") {
      next = timerReducer(next, { type: "prepare" }, inputs)
    }

    const timer = durableTimer(next.timer)
    if (timer !== latest.timer || next.preferences !== latest.preferences) {
      const durable = { preferences: next.preferences, timer }
      const raw = JSON.stringify({ version: VERSION, ...durable })
      try {
        write(raw)
        lastRaw = raw
        lastSaved = durable
        hasSaved = true
      } catch {
        canPersist = false
      }
    }
    publish(next)
  }

  async function dispatch(action: TimerAction) {
    if (!canPersist || !withLock) return inMemory(action)
    let entered = false
    try {
      await withLock(() => {
        entered = true
        transact(action)
      })
    } catch (error) {
      if (entered) throw error
      canPersist = false
      inMemory(action)
    }
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    dispatch,
    refresh: () => dispatch({ type: "sync" }),
  }
}

export function createBrowserTimerStore() {
  return createTimerStore({
    read: () => window.localStorage.getItem(TIMER_STORAGE_KEY),
    write: (value) => window.localStorage.setItem(TIMER_STORAGE_KEY, value),
    withLock: navigator.locks
      ? (work) => navigator.locks.request(TIMER_STORAGE_KEY, () => work())
      : undefined,
    now: Date.now,
    random: Math.random,
    newId: () =>
      crypto.randomUUID?.() ??
      crypto.getRandomValues(new Uint32Array(4)).join("-"),
  })
}
