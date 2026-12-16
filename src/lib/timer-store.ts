import {
  MINUTE_MS,
  idleTimer,
  initialTimerData,
  isSavedBreakMinutes,
  isPauseMode,
  isWorkMinutes,
  timerReducer,
  validateRange,
  workRange,
  type Session,
  type TimerAction,
  type TimerData,
  type TimerInputs,
  type TimerState,
} from "./timer"
import { missionForScene, sceneFor, type DiscoveryHistory } from "./novelty"
import type { AnalyticsTransition } from "./analytics"
import {
  analyticsConsentScope,
  appSourceProperties,
  browserAnalytics,
  captureBrowserTransition,
} from "./browser-beta"
import {
  readDiscovery,
  recordFocus,
  restoreHistory,
  RECENT_MISSION_LIMIT,
  type FocusHistoryEntry,
} from "./history"
import {
  analyticsConsentFor,
  defaultSettings,
  migrateSettings,
  restoreSettings,
  type Settings,
} from "./settings"
import { playCompletionAlert } from "./session-alerts"
import {
  addRestAward,
  initialRestBalance,
  redeemRest,
  restAward,
  restoreRestBalance,
  SPECIAL_REST,
  type RestBalance,
} from "./rest"
import {
  awardRestCredits,
  canRedeemBreak,
  initialRestCredits,
  redeemBreakCredits,
  restoreRestCredits,
  type RestCredits,
} from "./rest-credits"
import {
  awardCompletion,
  equipKeepsake,
  initialProgression,
  restoreProgression,
  restoreReceipt,
  type CompletionReward,
  type KeepsakeId,
  type Progression,
} from "./rewards"

export const TIMER_STORAGE_KEY = "flodoro:timer"
const VERSION = 3
const LEGACY_KEYS = [
  "theme",
  "flodoro:reduce-motion",
  "flodoro:discovery",
] as const

type TimerEnvironment = {
  read: () => string | null
  write: (value: string) => void
  legacy?: () => { settings: Settings; visited: boolean } | undefined
  removeLegacy?: () => void
  onElapsed?: (session: Session, settings: Settings) => void
  onCommit?: (settings: Settings, change?: AnalyticsTransition) => void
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
  const start = timeValue(value.startedAt) ? { startedAt: value.startedAt } : {}
  if (value.kind === "break" && value.variant === "retreat") {
    if (
      !isWorkMinutes(value.minutes) ||
      value.mode !== "pausable" ||
      sceneId !== SPECIAL_REST.sceneId
    )
      return null
    return {
      kind: "break",
      variant: "retreat",
      ...start,
      id,
      minutes: value.minutes,
      mode: "pausable",
      sceneId: SPECIAL_REST.sceneId,
    }
  }
  if (
    value.kind === "break" &&
    isSavedBreakMinutes(value.minutes) &&
    value.mode === "pausable"
  ) {
    return {
      kind: "break",
      ...start,
      id,
      minutes: value.minutes,
      mode: "pausable",
      sceneId,
      ...(timeValue(value.restCreditCost) && value.restCreditCost > 0
        ? { restCreditCost: value.restCreditCost }
        : {}),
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
    ...start,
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

export function decodeTimer(
  value: unknown,
  range: ReturnType<typeof workRange>
): TimerState {
  if (!record(value)) return idleTimer
  if (
    value.status === "ready" &&
    isWorkMinutes(value.minutes) &&
    value.minutes >= range.min &&
    value.minutes <= range.max
  ) {
    const discovery = readDiscovery(value.discovery)
    const scene = sceneFor(discovery?.sceneId ?? null)
    return {
      status: "ready",
      minutes: value.minutes,
      discovery: discovery
        ? {
            missionId: missionForScene(discovery.missionId, scene).id,
            sceneId: scene.id,
          }
        : undefined,
    }
  }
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

type SavedTimer = {
  data: TimerData
  recentMissions: readonly DiscoveryHistory[]
  history: readonly FocusHistoryEntry[]
  settings: Settings
  visited: boolean
  generation: string
  progression: Progression
  rest: RestBalance
  restCredits: RestCredits
  receipt: CompletionReward | null
}
export type StoreAction =
  | TimerAction
  | { type: "equip-keepsake"; id: KeepsakeId | null }
  | { type: "settings"; changes: Partial<Settings> }
  | { type: "visit" }
  | { type: "clear-data" }

const emptyTimer: SavedTimer = {
  data: initialTimerData,
  recentMissions: [],
  history: [],
  settings: defaultSettings,
  visited: false,
  generation: "",
  progression: initialProgression,
  rest: initialRestBalance,
  restCredits: initialRestCredits,
  receipt: null,
}

export type TimerSnapshot = SavedTimer & {
  lastStarted: DiscoveryHistory | null
  persistence: "last-saved" | "temporary" | null
}

export type TimerStore = ReturnType<typeof createTimerStore>

const initialTimerSnapshot: TimerSnapshot = {
  ...emptyTimer,
  lastStarted: null,
  persistence: null,
}

export function getInitialTimerSnapshot(): TimerSnapshot {
  return initialTimerSnapshot
}

function workDiscovery(timer: TimerState): DiscoveryHistory | null {
  if (!("session" in timer) || timer.session.kind !== "work") return null
  return { missionId: timer.session.missionId, sceneId: timer.session.sceneId }
}

function decodeSnapshot(
  raw: string | null,
  legacy?: TimerEnvironment["legacy"]
) {
  if (raw === null) {
    const previous = legacy?.()
    return {
      saved: previous ? { ...emptyTimer, ...previous } : emptyTimer,
      migrate: !!previous?.visited,
    }
  }
  const parsed: unknown = JSON.parse(raw)
  if (
    !record(parsed) ||
    (parsed.version !== 1 && parsed.version !== 2 && parsed.version !== VERSION)
  )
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
  const timerPreferences = {
    mode,
    customRange: bounds && !("error" in validateRange(bounds)) ? bounds : null,
  } as const
  const timer = decodeTimer(parsed.timer, workRange(timerPreferences))
  const old = parsed.version === 1
  const lastStarted = readDiscovery(parsed.lastStarted) ?? workDiscovery(timer)
  const recentMissions = Array.isArray(parsed.recentMissions)
    ? parsed.recentMissions
        .slice(0, RECENT_MISSION_LIMIT)
        .map(readDiscovery)
        .filter((item) => item !== null)
    : lastStarted
      ? [lastStarted]
      : []
  const progression = restoreProgression(parsed.progression)
  const history = restoreHistory(parsed.history)
  const restCredits =
    parsed.version === VERSION
      ? restoreRestCredits(parsed.restCredits)
      : awardRestCredits(
          initialRestCredits,
          history.reduce(
            (minutes, entry) =>
              entry.outcome === "elapsed" &&
              progression.awardedSessionIds.includes(entry.id)
                ? minutes + entry.minutes
                : minutes,
            0
          )
        ).credits
  const saved: SavedTimer = {
    data: {
      preferences: timerPreferences,
      timer,
    },
    recentMissions,
    history,
    settings: old
      ? (legacy?.()?.settings ?? defaultSettings)
      : restoreSettings(parsed.settings),
    visited: old || parsed.visited === true,
    generation: typeof parsed.generation === "string" ? parsed.generation : "",
    progression,
    rest: restoreRestBalance(parsed.rest),
    restCredits,
    receipt: restoreReceipt(parsed.receipt, timer, progression),
  }
  return { saved, migrate: parsed.version !== VERSION }
}

function applyAction(
  saved: SavedTimer,
  action: StoreAction,
  inputs: TimerInputs,
  allowReward = true,
  allowRedemption = true
) {
  // Settle the deadline first. A command can consume an elapsed result in this
  // same transaction, so capture its reward before applying that command.
  const settled = timerReducer(saved.data, { type: "sync" }, inputs)
  const elapsed =
    settled.timer !== saved.data.timer && settled.timer.status === "completed"
      ? settled.timer.session
      : null
  const reward =
    elapsed && allowReward
      ? awardCompletion(saved.progression, settled.timer)
      : { progression: saved.progression, receipt: saved.receipt }
  const gain =
    reward.receipt && elapsed?.kind === "work"
      ? restAward(saved.rest.points, elapsed.minutes)
      : null
  const rest = gain ? addRestAward(saved.rest, gain) : saved.rest
  const creditAward =
    reward.receipt && elapsed?.kind === "work"
      ? awardRestCredits(saved.restCredits, elapsed.minutes)
      : null
  const earnedCredits = creditAward?.credits ?? saved.restCredits
  const redeemed =
    action.type === "start-rest" && allowRedemption
      ? redeemRest(rest, action.redemptions)
      : null
  const eligibleBreak =
    action.type === "start-break" &&
    allowRedemption &&
    canRedeemBreak(earnedCredits, action.minutes, action.redemptions)
  const proposed =
    action.type === "equip-keepsake" ||
    action.type === "sync" ||
    action.type === "settings" ||
    action.type === "visit" ||
    action.type === "clear-data" ||
    (action.type === "start-rest" && !redeemed) ||
    (action.type === "start-break" && !eligibleBreak)
      ? settled
      : timerReducer(settled, action, inputs)
  const startedBreak =
    action.type === "start-break" &&
    proposed !== settled &&
    proposed.timer.status === "running"
  const spent = startedBreak
    ? redeemBreakCredits(
        earnedCredits,
        action.minutes,
        action.redemptions,
        proposed.timer.session.id
      )
    : null
  const settings =
    action.type === "settings"
      ? restoreSettings({ ...saved.settings, ...action.changes })
      : saved.settings
  let data = startedBreak && !spent ? settled : proposed
  if (
    data.timer.status === "ready" &&
    settings.preferredSceneId &&
    settings.preferredSceneId !== saved.settings.preferredSceneId
  ) {
    const scene = sceneFor(settings.preferredSceneId)
    data = timerReducer(
      data,
      {
        type: "prepare",
        replaceDiscovery: true,
        discovery: {
          sceneId: scene.id,
          missionId: missionForScene(data.timer.discovery?.missionId, scene).id,
        },
      },
      inputs
    )
  }

  const started =
    settled.timer.status === "ready" && data.timer.status === "running"
      ? workDiscovery(data.timer)
      : null
  const history = elapsed
    ? recordFocus(saved.history, settled.timer)
    : data.timer !== settled.timer
      ? recordFocus(saved.history, data.timer)
      : saved.history
  const next: SavedTimer = {
    ...saved,
    data,
    rest: redeemed && data.timer !== settled.timer ? redeemed : rest,
    restCredits: spent ?? earnedCredits,
    recentMissions: started
      ? [started, ...saved.recentMissions].slice(0, RECENT_MISSION_LIMIT)
      : saved.recentMissions,
    history,
    settings,
    visited: action.type === "visit" || saved.visited,
    progression:
      action.type === "equip-keepsake" &&
      (data.timer.status === "idle" || data.timer.status === "ready")
        ? equipKeepsake(reward.progression, action.id)
        : reward.progression,
    receipt:
      data.timer.status === "completed" &&
      data.timer.session.id === reward.receipt?.sessionId
        ? gain
          ? {
              ...reward.receipt,
              rest: gain,
              ...(creditAward && {
                credits: {
                  earned: creditAward.earned,
                  unlocked: creditAward.unlocked,
                },
              }),
            }
          : reward.receipt
        : null,
  }
  return { next, elapsed, specialRestUnlocked: !!gain?.tokens }
}

export function createTimerStore(environment: TimerEnvironment) {
  const { read, write, withLock, now, random, newId } = environment
  const listeners = new Set<() => void>()
  let canPersist = withLock !== undefined
  let lastRaw: string | null | undefined
  let lastSaved = emptyTimer
  let hasSaved = false
  let needsMigration = false

  function readSaved() {
    const raw = read()
    if (raw !== lastRaw) {
      if (raw !== null) hasSaved = true
      const decoded = decodeSnapshot(raw, environment.legacy)
      lastSaved = decoded.saved
      needsMigration = decoded.migrate
      lastRaw = raw
    }
    return lastSaved
  }

  let initialData = emptyTimer
  try {
    initialData = readSaved()
  } catch {
    canPersist = false
  }

  function persistenceNotice() {
    if (canPersist) return null
    return hasSaved ? ("last-saved" as const) : ("temporary" as const)
  }

  function expose(saved: SavedTimer): TimerSnapshot {
    return {
      ...saved,
      lastStarted: saved.recentMissions[0] ?? null,
      persistence: persistenceNotice(),
    }
  }
  let snapshot =
    initialData === emptyTimer && canPersist
      ? initialTimerSnapshot
      : expose(initialData)

  function publish(next: SavedTimer, change?: AnalyticsTransition) {
    const persistence = persistenceNotice()
    environment.onCommit?.(
      persistence ? defaultSettings : next.settings,
      change
    )
    if (
      snapshot.data.timer === next.data.timer &&
      snapshot.data.preferences === next.data.preferences &&
      snapshot.recentMissions === next.recentMissions &&
      snapshot.history === next.history &&
      snapshot.settings === next.settings &&
      snapshot.visited === next.visited &&
      snapshot.generation === next.generation &&
      snapshot.progression === next.progression &&
      snapshot.rest === next.rest &&
      snapshot.restCredits === next.restCredits &&
      snapshot.receipt === next.receipt &&
      snapshot.persistence === persistence
    )
      return
    snapshot = expose(next)
    for (const listener of listeners) listener()
  }

  function inMemory(action: StoreAction) {
    if (action.type === "clear-data") {
      publish({ ...emptyTimer, generation: newId() })
      return
    }
    const timer = lastSaved.data.timer
    const active = snapshot.data.timer
    const shared = timer.status === "running" || timer.status === "paused"
    const allowReward = !(
      shared &&
      "session" in active &&
      timer.session.id === active.session.id
    )
    const { next, elapsed } = applyAction(
      snapshot,
      action,
      { now: now(), random, newId },
      allowReward,
      false
    )
    publish(next)
    if (elapsed && allowReward) environment.onElapsed?.(elapsed, next.settings)
  }

  function save(next: SavedTimer) {
    const { data, ...metadata } = next
    const raw = JSON.stringify({ version: VERSION, ...data, ...metadata })
    write(raw)
    lastRaw = raw
    lastSaved = next
    if (needsMigration) removeLegacy()
    needsMigration = false
    hasSaved = true
  }

  function removeLegacy() {
    try {
      environment.removeLegacy?.()
    } catch {
      /* The current snapshot takes precedence. */
    }
  }

  function transact(action: StoreAction, generation: string) {
    if (!canPersist && action.type !== "clear-data") return inMemory(action)

    let saved: SavedTimer
    try {
      saved = readSaved()
    } catch {
      if (action.type !== "clear-data") {
        canPersist = false
        return inMemory(action)
      }
      saved = snapshot
    }
    if (saved.generation !== generation) {
      publish(saved)
      return
    }
    if (action.type === "clear-data") {
      const cleared = { ...emptyTimer, generation: newId() }
      try {
        save(cleared)
        canPersist = true
        removeLegacy()
      } catch {
        canPersist = false
      }
      publish(cleared)
      return
    }

    const latest = saved.data
    const {
      next: applied,
      elapsed,
      specialRestUnlocked,
    } = applyAction(saved, action, {
      now: now(),
      random,
      newId,
    })
    let next = applied

    const { progression, receipt } = next
    const { preferences, timer } = next.data
    if (
      timer !== latest.timer ||
      preferences !== latest.preferences ||
      progression !== saved.progression ||
      next.rest !== saved.rest ||
      next.restCredits !== saved.restCredits ||
      receipt !== saved.receipt ||
      next.history !== saved.history ||
      next.settings !== saved.settings ||
      next.visited !== saved.visited ||
      (action.type === "visit" && needsMigration)
    ) {
      try {
        save(next)
      } catch {
        canPersist = false
        if (
          (action.type === "start-rest" &&
            next.rest.redemptions !== saved.rest.redemptions) ||
          (action.type === "start-break" &&
            next.restCredits.redemptions !== saved.restCredits.redemptions)
        ) {
          publish(saved)
          return
        }
        if (elapsed)
          next = {
            ...next,
            progression: saved.progression,
            rest: saved.rest,
            restCredits: saved.restCredits,
            receipt: null,
          }
      }
    }
    publish(
      next,
      canPersist
        ? {
            action: action.type,
            before: latest,
            after: next.data,
            elapsed,
            specialRestUnlocked,
            firstMainAppStart:
              action.type === "start-work" &&
              latest.timer.status === "ready" &&
              next.data.timer.status === "running" &&
              next.data.timer.session.kind === "work" &&
              !saved.recentMissions.length &&
              !saved.history.length &&
              !saved.progression.completedSessions,
            rewardIds: progression.unlockedIds.filter(
              (id) => !saved.progression.unlockedIds.includes(id)
            ),
          }
        : undefined
    )
    if (elapsed && canPersist) environment.onElapsed?.(elapsed, next.settings)
  }

  async function dispatch(action: StoreAction) {
    if (!withLock || (!canPersist && action.type !== "clear-data"))
      return inMemory(action)
    const generation = snapshot.generation
    let entered = false
    try {
      await withLock(() => {
        entered = true
        transact(action, generation)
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
    legacy: () => {
      const [theme, motion, discovery] = LEGACY_KEYS.map((key) => {
        try {
          return window.localStorage.getItem(key)
        } catch {
          return null
        }
      })
      if (!theme && !motion && !discovery) return undefined
      return {
        settings: migrateSettings(theme, motion, discovery),
        visited: true,
      }
    },
    removeLegacy: () => {
      for (const key of LEGACY_KEYS) {
        try {
          window.localStorage.removeItem(key)
        } catch {
          /* Version two ignores legacy keys. */
        }
      }
    },
    onElapsed: playCompletionAlert,
    onCommit: (settings, change) => {
      browserAnalytics.syncConsent(
        analyticsConsentFor(settings, analyticsConsentScope),
        appSourceProperties()
      )
      if (change) captureBrowserTransition(change)
    },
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
