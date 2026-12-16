import { restoreHistory, type FocusHistoryEntry } from "../history"
import { restoreProgression, restoreReceipt } from "../rewards"
import { restoreRestBalance } from "../rest"
import { restCreditCost, restoreRestCredits } from "../rest-credits"
import { restoreSettings, type Settings } from "../settings"
import { workRange, validateRange, isPauseMode } from "../timer"
import {
  decodeTimer,
  getInitialTimerSnapshot,
  type StoreAction,
  type TimerSnapshot,
} from "../timer-store"
import type { Json } from "./database.types"

export function object(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

export function timestamp(value: unknown) {
  return typeof value === "string" ? Date.parse(value) : NaN
}

export type CloudState = ReturnType<typeof readCloudState>
export function readCloudState(value: unknown, userId: string) {
  const raw = object(value)
  const progress = object(raw.progression)
  const serverNow = timestamp(raw.serverNow)
  const revision = progress.revision
  if (
    raw.userId !== userId ||
    progress.user_id !== userId ||
    !Number.isFinite(serverNow) ||
    typeof revision !== "number" ||
    !Number.isSafeInteger(revision) ||
    revision < 0 ||
    !Array.isArray(raw.history) ||
    !Array.isArray(raw.recentMissions)
  )
    return null
  const row = object(raw.session)
  if (
    raw.session !== null &&
    (row.user_id !== userId || typeof row.id !== "string")
  )
    return null
  return {
    raw,
    progress,
    row,
    serverNow,
    revision,
    id: typeof row.id === "string" ? row.id : null,
  }
}

export function historyFromCloud(items: unknown[]): FocusHistoryEntry[] {
  return items.flatMap((item) => {
    const row = object(item)
    const kind =
      row.kind === "break" || row.kind === "retreat" ? row.kind : "work"
    const [entry] = restoreHistory([
      {
        id: row.id,
        minutes: row.planned_minutes,
        outcome: row.outcome,
        finishedAt: timestamp(row.ended_at),
        missionId: row.mission_id ?? "open-focus",
        sceneId: row.scene_id,
      },
    ])
    const source =
      row.source === "legacy" || row.source === "chrome" ? row.source : "web"
    return entry
      ? [
          {
            ...entry,
            kind,
            source,
            actualMs:
              typeof row.actual_ms === "number" &&
              Number.isSafeInteger(row.actual_ms) &&
              row.actual_ms >= 0
                ? row.actual_ms
                : undefined,
          },
        ]
      : []
  })
}

export function projectCloudState(
  state: NonNullable<CloudState>,
  device: Settings,
  offset: number,
  task: string
): TimerSnapshot {
  const { raw, progress, row } = state
  const pref = object(raw.preferences)
  const range = {
    min: Number(pref.duration_min),
    max: Number(pref.duration_max),
  }
  const preferences = {
    customRange: "error" in validateRange(range) ? null : range,
    mode: isPauseMode(pref.pause_mode)
      ? pref.pause_mode
      : ("pausable" as const),
  }
  const discovery = { missionId: row.mission_id, sceneId: row.scene_id }
  const session = {
    id: row.id,
    startedAt: timestamp(row.started_at),
    minutes: row.planned_minutes,
    kind: row.kind === "work" ? "work" : "break",
    mode: row.pause_mode,
    sceneId: row.scene_id,
    missionId: row.mission_id,
    task,
    keepsakeId: row.equipped_keepsake,
    ...(row.kind === "retreat" && { variant: "retreat" }),
    ...(row.kind === "break" && {
      restCreditCost: restCreditCost(Number(row.planned_minutes)),
    }),
  }
  const timer = decodeTimer(
    {
      status: row.status,
      session,
      discovery,
      minutes: row.planned_minutes,
      deadline: Math.round(timestamp(row.deadline) - offset),
      runStartRemainingMs: row.remaining_ms,
      remainingMs: row.remaining_ms,
      finishedAt: timestamp(row.ended_at),
      outcome: row.outcome,
    },
    workRange(preferences)
  )
  const progression = restoreProgression({
    focusMinutes: progress.focus_minutes,
    completedSessions: progress.completed_sessions,
    unlockedIds: raw.keepsakes,
    equippedId: progress.equipped_keepsake,
    awardedSessionIds: row.receipt && state.id ? [state.id] : [],
  })
  const recentMissions = (raw.recentMissions as unknown[])
    .slice(0, 5)
    .flatMap((item) => {
      const r = object(item)
      return typeof r.mission_id === "string" && typeof r.scene_id === "string"
        ? [{ missionId: r.mission_id, sceneId: r.scene_id }]
        : []
    })
  return {
    ...getInitialTimerSnapshot(),
    generation: String(raw.userId),
    data: { timer, preferences },
    settings: restoreSettings({
      ...device,
      preferredSceneId: pref.preferred_environment,
    }),
    progression,
    recentMissions,
    lastStarted: recentMissions[0] ?? null,
    history: historyFromCloud((raw.history as unknown[]).slice(0, 50)),
    rest: restoreRestBalance({
      points: progress.retreat_points,
      tokens: progress.retreat_tokens,
    }),
    restCredits: restoreRestCredits({
      version: 1,
      balance: progress.rest_credits,
    }),
    receipt: restoreReceipt(row.receipt, timer, progression),
    visited: true,
  }
}

export function cloudCommand(
  action: StoreAction,
  id: string | null
): { action: string; payload: Json } | null {
  switch (action.type) {
    case "visit":
    case "clear-data":
    case "sync":
      return null
    case "settings":
      return "preferredSceneId" in action.changes
        ? {
            action: "set-environment",
            payload: { sceneId: action.changes.preferredSceneId ?? null },
          }
        : null
    case "start-work":
      return {
        action: action.type,
        payload: {
          sessionId: id,
          minutes: action.minutes,
          mode: action.mode,
          discovery: {
            missionId: action.details.missionId,
            sceneId: action.details.sceneId,
          },
        },
      }
    default: {
      const { type, ...payload } = action
      return { action: type, payload }
    }
  }
}

export function guestBaseline(guest: TimerSnapshot, importId: string) {
  const { progression, rest, restCredits, history } = guest
  if (
    "session" in guest.data.timer ||
    (!progression.completedSessions && !history.length)
  )
    return null
  return {
    importId,
    version: 1,
    focusMinutes: progression.focusMinutes,
    completedSessions: progression.completedSessions,
    equippedId: progression.equippedId,
    unlockedIds: [...progression.unlockedIds],
    retreatPoints: rest.points,
    retreatTokens: rest.tokens,
    restCredits: restCredits.balance,
    history: history.map(
      ({ id, minutes, outcome, finishedAt, missionId, sceneId }) => ({
        id,
        minutes,
        outcome,
        finishedAt,
        missionId,
        sceneId,
      })
    ),
  }
}
