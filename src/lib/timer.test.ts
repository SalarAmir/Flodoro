import { describe, expect, it, vi } from "vitest"
import {
  BREAK_MINUTES,
  DEFAULT_RANGE,
  MAX_MINUTES,
  MINUTE_MS,
  countdownParts,
  drawDuration,
  initialTimerData,
  remainingTime,
  timerReducer,
  validateRange,
  workRange,
  type TimerAction,
  type TimerData,
} from "./timer"

const work = { task: "Draft", missionId: "quiet", sceneId: "greenhouse" }

function setup() {
  let now = 1_000_000
  let data: TimerData = initialTimerData
  const random = vi.fn(() => 0)
  const newId = vi.fn(() => "session-id")
  const send = (action: TimerAction) =>
    (data = timerReducer(data, action, { now, random, newId }))
  return {
    current: () => data,
    time: () => now,
    advance: (milliseconds: number) => {
      now += milliseconds
    },
    random,
    newId,
    send,
    start() {
      if (data.timer.status !== "ready") send({ type: "prepare" })
      if (data.timer.status !== "ready")
        throw new Error("Expected a work draft")
      const { preferences, timer } = data
      const started = send({
        type: "start-work",
        minutes: timer.minutes,
        mode: preferences.mode,
        range: workRange(preferences),
        details: work,
      }).timer
      if (started.status !== "running")
        throw new Error("Expected a running work session")
      return started
    },
  }
}

describe("duration selection", () => {
  it("draws all inclusive default durations with equal-width RNG buckets", () => {
    expect(drawDuration(DEFAULT_RANGE, () => 0)).toBe(25)
    expect(drawDuration(DEFAULT_RANGE, () => 0.9999999999999999)).toBe(55)
    const counts = new Map<number, number>()
    for (let index = 0; index < 700; index++) {
      const duration = drawDuration(DEFAULT_RANGE, () => (index + 0.5) / 700)!
      counts.set(duration, (counts.get(duration) ?? 0) + 1)
    }
    expect([...counts]).toEqual(
      [25, 30, 35, 40, 45, 50, 55].map((minutes) => [minutes, 100])
    )
  })

  it("uses only multiples of five inside inclusive custom bounds", () => {
    expect(drawDuration({ min: 12, max: 24 }, () => 0)).toBe(15)
    expect(drawDuration({ min: 12, max: 24 }, () => 0.999)).toBe(20)
    expect(drawDuration({ min: 61, max: 77 }, () => 0)).toBe(65)
    expect(drawDuration({ min: 61, max: 77 }, () => 0.999)).toBe(75)
    expect(drawDuration({ min: 5, max: 10 }, () => 0.999)).toBe(10)
  })

  it.each([
    { min: 0, max: 10 },
    { min: -10, max: 20 },
    { min: 2.5, max: 18 },
    { min: 20, max: 15 },
    { min: 20, max: 20 },
    { min: 21, max: 24 },
    { min: 16, max: 22 },
    { min: 5, max: Infinity },
    { min: 5, max: MAX_MINUTES + 1 },
  ])("rejects invalid range $min to $max before drawing", (range) => {
    const random = vi.fn()
    expect(validateRange(range)).toHaveProperty("error")
    expect(drawDuration(range, random)).toBeNull()
    expect(random).not.toHaveBeenCalled()
    expect(setup().send({ type: "set-range", range })).toBe(initialTimerData)
  })

  it("rerolls uniformly among the other durations", () => {
    expect(
      Array.from({ length: 6 }, (_, index) =>
        drawDuration(DEFAULT_RANGE, () => (index + 0.5) / 6, 40)
      )
    ).toEqual([25, 30, 35, 45, 50, 55])

    const timer = setup()
    expect(timer.send({ type: "reroll" }).timer.status).toBe("idle")
    expect(timer.send({ type: "prepare" }).timer).toEqual({
      status: "ready",
      minutes: 25,
    })
    expect(timer.send({ type: "reroll" }).timer).toEqual({
      status: "ready",
      minutes: 30,
    })
    expect(timer.random).toHaveBeenCalledTimes(2)
  })

  it("re-prepares a draft on range save and default reset, with no draw on changing pause mode", () => {
    const timer = setup()
    timer.send({ type: "prepare" })
    expect(
      timer.send({ type: "set-range", range: { min: 61, max: 80 } }).timer
    ).toEqual({ status: "ready", minutes: 65 })
    expect(timer.send({ type: "set-mode", mode: "unpausable" }).timer).toEqual({
      status: "ready",
      minutes: 65,
    })
    expect(timer.send({ type: "set-range", range: null }).timer).toEqual({
      status: "ready",
      minutes: 25,
    })
    expect(timer.random).toHaveBeenCalledTimes(3)
  })
})

describe("session transitions", () => {
  it("starts with the revealed duration and rejects stale or active start, reroll, and preference actions", () => {
    const timer = setup()
    timer.send({ type: "prepare" })
    const stale: TimerAction = {
      type: "start-work",
      minutes: 30,
      mode: "pausable",
      range: DEFAULT_RANGE,
      details: work,
    }
    expect(timer.send(stale).timer.status).toBe("ready")
    const running = timer.start()
    expect(running.session).toMatchObject({
      minutes: 25,
      mode: "pausable",
      ...work,
    })
    const active = timer.current()
    for (const action of [
      stale,
      { type: "reroll" },
      { type: "prepare" },
      { type: "set-mode", mode: "unpausable" },
      { type: "set-range", range: { min: 5, max: 10 } },
    ] as const) {
      expect(timer.send(action)).toBe(active)
    }
    expect(timer.random).toHaveBeenCalledTimes(1)
    expect(timer.newId).toHaveBeenCalledTimes(1)
  })

  it("pauses at the exact remainder, resumes from it, and resets to the same duration paused", () => {
    const timer = setup()
    const running = timer.start()
    const sessionId = running.session.id
    timer.advance(12_345)
    const paused = timer.send({ type: "pause", sessionId }).timer
    if (paused.status !== "paused") throw new Error("Expected paused")
    const remainder = 25 * MINUTE_MS - 12_345
    expect(remainingTime(paused, timer.time())).toBe(remainder)
    timer.advance(600_000)
    expect(remainingTime(paused, timer.time())).toBe(remainder)
    expect(timer.send({ type: "resume", sessionId }).timer).toMatchObject({
      status: "running",
      deadline: timer.time() + remainder,
      runStartRemainingMs: remainder,
      session: running.session,
    })
    expect(timer.send({ type: "reset", sessionId }).timer).toEqual({
      status: "paused",
      session: running.session,
      remainingMs: 25 * MINUTE_MS,
    })
    expect(timer.random).toHaveBeenCalledTimes(1)
    expect(timer.newId).toHaveBeenCalledTimes(1)
  })

  it("rejects pause, resume, and reset in an unpausable session", () => {
    const timer = setup()
    timer.send({ type: "set-mode", mode: "unpausable" })
    const running = timer.start()
    for (const type of ["pause", "resume", "reset"] as const) {
      expect(timer.send({ type, sessionId: running.session.id }).timer).toBe(
        running
      )
    }
  })

  it.each(["pausable", "unpausable"] as const)(
    "permits a neutral early exit in %s mode",
    (mode) => {
      const timer = setup()
      timer.send({ type: "set-mode", mode })
      const { session } = timer.start()
      timer.advance(MINUTE_MS)
      if (mode === "pausable")
        timer.send({ type: "pause", sessionId: session.id })
      expect(timer.send({ type: "end", sessionId: session.id }).timer).toEqual({
        status: "completed",
        session,
        outcome: "ended",
        finishedAt: timer.time(),
      })
    }
  )

  it.each(["pause", "end", "reset"] as const)(
    "settles expiry before %s and keeps the terminal result stable",
    (type) => {
      const timer = setup()
      const running = timer.start()
      timer.advance(25 * MINUTE_MS + 9_000)
      const sessionId = running.session.id
      const expired = timer.send({ type, sessionId })
      expect(expired.timer).toEqual({
        status: "completed",
        session: running.session,
        outcome: "elapsed",
        finishedAt: running.deadline,
      })
      expect(timer.send({ type: "sync" })).toBe(expired)
      expect(timer.send({ type: "end", sessionId })).toBe(expired)
      expect(timer.send({ type: "acknowledge", sessionId: "stale" })).toBe(
        expired
      )
      expect(timer.send({ type: "acknowledge", sessionId }).timer.status).toBe(
        "idle"
      )
    }
  )

  it.each(BREAK_MINUTES)(
    "uses a separate, pausable %s-minute break without drawing",
    (minutes) => {
      const timer = setup()
      timer.send({ type: "set-mode", mode: "unpausable" })
      const data = timer.send({
        type: "start-break",
        minutes,
        sceneId: "harbor",
      })
      expect(data.timer).toMatchObject({
        status: "running",
        deadline: timer.time() + minutes * MINUTE_MS,
        session: { kind: "break", mode: "pausable", minutes },
      })
      expect(data.preferences.mode).toBe("unpausable")
      expect(timer.random).not.toHaveBeenCalled()
      expect(
        timer.send({ type: "start-break", minutes: 5, sceneId: "harbor" })
      ).toBe(data)
    }
  )

  it("starts an optional break only for the matched completed work result", () => {
    const timer = setup()
    const running = timer.start()
    timer.advance(25 * MINUTE_MS)
    const complete = timer.send({ type: "sync" })
    const action = {
      type: "start-break",
      minutes: 10,
      sceneId: "harbor",
    } as const
    expect(timer.send(action)).toBe(complete)
    expect(
      timer.send({ ...action, resultId: running.session.id }).timer
    ).toMatchObject({
      status: "running",
      session: { kind: "break", minutes: 10 },
    })
    expect(timer.random).toHaveBeenCalledTimes(1)
  })

  it("caps a running remainder by the initial run and rounds up the visible seconds", () => {
    const timer = setup()
    const running = timer.start()
    expect(remainingTime(running, timer.time() - 5_000)).toBe(25 * MINUTE_MS)
    expect(countdownParts(1001).text).toBe("00:02")
    expect(countdownParts(1).text).toBe("00:01")
    expect(countdownParts(0).text).toBe("00:00")
    expect(countdownParts(65 * MINUTE_MS).text).toBe("1:05:00")
  })
})
