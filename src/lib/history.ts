import { isWorkMinutes, type TimerState } from "./timer"
import type { DiscoveryHistory } from "./novelty"

export const HISTORY_LIMIT = 50
export const RECENT_MISSION_LIMIT = 5
export type FocusHistoryEntry = DiscoveryHistory &
  Readonly<{
    id: string
    minutes: number
    outcome: "elapsed" | "ended"
    finishedAt: number
    kind?: "work" | "break" | "retreat"
    source?: "web" | "chrome" | "legacy"
    actualMs?: number
  }>

export function readDiscovery(value: unknown): DiscoveryHistory | null {
  if (!value || typeof value !== "object") return null
  const item = value as Partial<Record<keyof DiscoveryHistory, unknown>>
  return typeof item.missionId === "string" && typeof item.sceneId === "string"
    ? { missionId: item.missionId, sceneId: item.sceneId }
    : null
}

export function restoreHistory(value: unknown): FocusHistoryEntry[] {
  if (!Array.isArray(value)) return []
  const result: FocusHistoryEntry[] = []
  for (const entry of value.slice(0, HISTORY_LIMIT)) {
    const discovery = readDiscovery(entry)
    if (!discovery) continue
    const { id, minutes, outcome, finishedAt } = entry
    if (
      typeof id !== "string" ||
      !id ||
      !isWorkMinutes(minutes) ||
      (outcome !== "elapsed" && outcome !== "ended") ||
      !Number.isSafeInteger(finishedAt) ||
      finishedAt < 0 ||
      finishedAt > 8_640_000_000_000_000 ||
      result.some((item) => item.id === id)
    )
      continue
    result.push({ ...discovery, id, minutes, outcome, finishedAt })
  }
  return result
}

export function recordFocus(
  history: readonly FocusHistoryEntry[],
  timer: TimerState
) {
  if (
    timer.status !== "completed" ||
    timer.session.kind !== "work" ||
    history.some((item) => item.id === timer.session.id)
  )
    return history
  const { id, minutes, missionId, sceneId } = timer.session
  return [
    {
      id,
      minutes,
      missionId,
      sceneId,
      outcome: timer.outcome,
      finishedAt: timer.finishedAt,
    },
    ...history,
  ].slice(0, HISTORY_LIMIT)
}
