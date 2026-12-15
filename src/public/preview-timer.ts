import { discover, type DiscoveryHistory } from "@/lib/novelty"
import { decodeTimer } from "@/lib/timer-store"
import {
  idleTimer,
  initialTimerData,
  remainingTime,
  timerReducer,
  validateRange,
  workRange,
  type DurationRange,
  type TimerAction,
  type TimerData,
} from "@/lib/timer"

type Preview = { data: TimerData; now: number; fixed: boolean }
const initial: Preview = { data: initialTimerData, now: 0, fixed: false }

export function createPreviewTimer(
  id: string,
  onTransition?: (
    action: string,
    before: TimerData,
    after: TimerData,
    fixed: boolean
  ) => void
) {
  const key = "flodoro:public-timer:v1:" + id
  let snapshot = initial
  let loaded = false
  const listeners = new Set<() => void>()
  const clock = () => ({
    now: Date.now(),
    random: Math.random,
    newId: () => globalThis.crypto?.randomUUID?.() ?? String(Date.now()),
  })

  function getSnapshot() {
    if (loaded) return snapshot
    loaded = true
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(key) ?? "null")
      const range = saved?.range as DurationRange | undefined
      if (range && !("error" in validateRange(range))) {
        const timer = decodeTimer(saved.timer, range)
        if (
          !("session" in timer) ||
          (timer.session.kind === "work" && timer.session.mode === "pausable")
        ) {
          const input = clock()
          const data = timerReducer(
            { preferences: { customRange: range, mode: "pausable" }, timer },
            { type: "sync" },
            input
          )
          snapshot = {
            data,
            now: input.now,
            fixed: saved.fixed === true && range.min === range.max,
          }
        }
      }
    } catch {
      // The tool can still run when browser storage is disabled.
    }
    return snapshot
  }

  function publish(
    action: string,
    data: TimerData,
    now: number,
    fixed = snapshot.fixed
  ) {
    const previousData = snapshot.data
    const changed = data !== snapshot.data || fixed !== snapshot.fixed
    const previous = snapshot.data.timer
    const next = data.timer
    if (
      !changed &&
      (next.status !== "running" ||
        previous.status !== "running" ||
        Math.ceil(remainingTime(next, now) / 1000) ===
          Math.ceil(remainingTime(previous, snapshot.now) / 1000))
    )
      return
    snapshot = { data, now, fixed }
    if (changed) {
      try {
        window.sessionStorage.setItem(
          key,
          JSON.stringify({
            range: workRange(data.preferences),
            timer: data.timer,
            fixed,
          })
        )
      } catch {
        // State remains usable in memory.
      }
    }
    for (const listener of listeners) listener()
    if (changed) onTransition?.(action, previousData, data, fixed)
  }

  function dispatch(action: TimerAction) {
    const previous = getSnapshot()
    const input = clock()
    publish(action.type, timerReducer(previous.data, action, input), input.now)
  }

  function prepare(
    range: DurationRange,
    fixed: boolean,
    preferredSceneId: string | null
  ) {
    const previous = getSnapshot().data.timer
    if (
      previous.status === "running" ||
      previous.status === "paused" ||
      "error" in validateRange(range)
    )
      return
    const input = clock()
    const lastStarted: DiscoveryHistory | null =
      previous.status === "ready"
        ? (previous.discovery ?? null)
        : previous.status === "completed" && previous.session.kind === "work"
          ? previous.session
          : null
    const { mission, scene } = discover({
      preferredSceneId,
      lastStarted,
      random: input.random,
    })
    const data: TimerData = {
      timer: idleTimer,
      preferences: { customRange: range, mode: "pausable" },
    }
    publish(
      "prepare",
      timerReducer(
        data,
        {
          type: "prepare",
          discovery: { sceneId: scene.id, missionId: mission.id },
        },
        input
      ),
      input.now,
      fixed
    )
  }

  function start() {
    const { data } = getSnapshot()
    if (data.timer.status !== "ready") return
    dispatch({
      type: "start-work",
      minutes: data.timer.minutes,
      mode: "pausable",
      range: workRange(data.preferences),
      details: {
        task: "",
        missionId: "quiet",
        sceneId: "greenhouse",
        ...data.timer.discovery,
      },
    })
  }

  return {
    getSnapshot,
    getServerSnapshot: () => initial,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    dispatch,
    prepare,
    start,
  }
}
