import { describe, expect, it, vi } from "vitest"
import { createTimerStore } from "./timer-store"
import { MINUTE_MS, workRange, type TimerAction } from "./timer"

function browserFixture() {
  let now = 1_000_000
  let raw: string | null = null
  let lastLock = Promise.resolve()
  let id = 0
  const random = vi.fn(() => 0)
  const read = vi.fn(() => raw)
  const write = vi.fn((value: string) => {
    raw = value
  })
  const withLock = (work: () => void) => {
    const result = lastLock.then(work)
    lastLock = result.catch(() => {})
    return result
  }
  const environment = {
    now: () => now,
    read,
    write,
    withLock,
    random,
    newId: () => "session-" + ++id,
  }

  return {
    environment,
    random,
    read,
    write,
    replaceStored: (value: string) => {
      raw = value
    },
    advance: (milliseconds: number) => {
      now += milliseconds
    },
    tab: () => createTimerStore(environment),
  }
}

type TestTab = ReturnType<typeof createTimerStore>

function startAction(tab: TestTab): TimerAction {
  const { timer, preferences } = tab.getSnapshot().data
  if (timer.status !== "ready") throw new Error("Expected a revealed duration")
  return {
    type: "start-work",
    minutes: timer.minutes,
    mode: preferences.mode,
    range: workRange(preferences),
    details: { task: "Draft notes", missionId: "notes", sceneId: "study" },
  }
}

async function startWork(tab: TestTab) {
  await tab.dispatch({ type: "prepare" })
  await tab.dispatch(startAction(tab))
  const { timer } = tab.getSnapshot().data
  if (timer.status !== "running") throw new Error("Expected an active session")
  return timer
}

describe("timer persistence", () => {
  it("restores pause and custom range preferences without restoring an unstarted draw", async () => {
    const browser = browserFixture()
    const tab = browser.tab()
    await tab.dispatch({ type: "set-mode", mode: "unpausable" })
    await tab.dispatch({ type: "set-range", range: { min: 12, max: 24 } })
    await tab.dispatch({ type: "prepare" })
    expect(tab.getSnapshot().data.timer).toEqual({
      status: "ready",
      minutes: 15,
    })
    expect(browser.write).toHaveBeenCalledTimes(2)
    const reopened = browser.tab()
    expect(reopened.getSnapshot().data).toEqual({
      preferences: { mode: "unpausable", customRange: { min: 12, max: 24 } },
      timer: { status: "idle" },
    })
    await reopened.dispatch({ type: "set-range", range: null })
    expect(browser.tab().getSnapshot().data.preferences).toEqual({
      mode: "unpausable",
      customRange: null,
    })
  })

  it("restores the immutable running configuration and original deadline after reload", async () => {
    const browser = browserFixture()
    const tab = browser.tab()
    await tab.dispatch({ type: "set-mode", mode: "unpausable" })
    await tab.dispatch({ type: "set-range", range: { min: 70, max: 80 } })
    const running = await startWork(tab)
    browser.advance(17_345)
    const restored = browser.tab()
    await restored.refresh()
    expect(restored.getSnapshot().data.timer).toEqual(running)
    expect(restored.getSnapshot().data.timer).toMatchObject({
      session: { minutes: 70, mode: "unpausable", task: "Draft notes" },
    })
    expect(browser.random).toHaveBeenCalledTimes(1)
    expect(browser.write).toHaveBeenCalledTimes(3)
  })

  it("keeps the exact paused remainder across reload and elapsed wall time", async () => {
    const browser = browserFixture()
    const tab = browser.tab()
    const { session } = await startWork(tab)
    browser.advance(4231)
    await tab.dispatch({ type: "pause", sessionId: session.id })
    browser.advance(120 * MINUTE_MS)
    const restored = browser.tab()
    await restored.refresh()
    expect(restored.getSnapshot().data.timer).toEqual({
      status: "paused",
      session,
      remainingMs: 25 * MINUTE_MS - 4231,
    })
  })

  it("reconciles a deadline after reopening and writes completion only once across tabs", async () => {
    const browser = browserFixture()
    const original = browser.tab()
    const { session, deadline } = await startWork(original)
    browser.advance(30 * MINUTE_MS)
    const first = browser.tab()
    const second = browser.tab()
    await Promise.all([
      first.refresh(),
      second.dispatch({ type: "end", sessionId: session.id }),
      original.dispatch({ type: "pause", sessionId: session.id }),
    ])
    const expected = {
      status: "completed",
      session,
      outcome: "elapsed",
      finishedAt: deadline,
    }
    for (const tab of [first, second, original, browser.tab()]) {
      await tab.refresh()
      expect(tab.getSnapshot().data.timer).toEqual(expected)
    }
    expect(browser.write).toHaveBeenCalledTimes(2)
    await first.dispatch({ type: "acknowledge", sessionId: session.id })
    await second.dispatch({ type: "end", sessionId: session.id })
    expect(browser.tab().getSnapshot().data.timer.status).toBe("idle")
    expect(browser.write).toHaveBeenCalledTimes(3)
  })

  it("serializes competing starts and rejects a differently configured stale draft", async () => {
    const browser = browserFixture()
    const first = browser.tab()
    const second = browser.tab()
    await first.dispatch({ type: "prepare" })
    await second.dispatch({ type: "prepare" })
    const staleStart = startAction(second)
    await first.dispatch({ type: "set-range", range: { min: 5, max: 10 } })
    await second.dispatch(staleStart)
    expect(second.getSnapshot().data.timer).toEqual({
      status: "ready",
      minutes: 5,
    })
    await Promise.all([
      first.dispatch(startAction(first)),
      second.dispatch(startAction(second)),
    ])
    expect(first.getSnapshot().data.timer).toMatchObject({
      status: "running",
      session: { id: "session-1", minutes: 5 },
    })
    expect(second.getSnapshot().data.timer).toEqual(
      first.getSnapshot().data.timer
    )
    expect(browser.write).toHaveBeenCalledTimes(2)
  })

  it("requires the newly displayed mode before starting a draft from a stale tab", async () => {
    const browser = browserFixture()
    const first = browser.tab()
    const second = browser.tab()
    await first.dispatch({ type: "prepare" })
    const staleStart = startAction(first)
    await second.dispatch({ type: "set-mode", mode: "unpausable" })
    await first.dispatch(staleStart)
    expect(first.getSnapshot().data.timer).toEqual({
      status: "ready",
      minutes: 25,
    })
    expect(browser.random).toHaveBeenCalledTimes(1)
    await first.dispatch(startAction(first))
    expect(first.getSnapshot().data.timer).toMatchObject({
      status: "running",
      session: { mode: "unpausable", minutes: 25 },
    })
  })

  it("reads valid preferences independently from a damaged active state", () => {
    const browser = browserFixture()
    browser.replaceStored(
      JSON.stringify({
        version: 1,
        preferences: { mode: "unpausable", customRange: { min: 61, max: 76 } },
        timer: { status: "running", deadline: "bad", session: { minutes: 25 } },
      })
    )
    expect(browser.tab().getSnapshot().data).toEqual({
      preferences: { mode: "unpausable", customRange: { min: 61, max: 76 } },
      timer: { status: "idle" },
    })
    expect(browser.write).not.toHaveBeenCalled()
  })

  it.each(["not valid JSON", '{"version":2}'])(
    "keeps an unreadable snapshot intact and works in memory (%s)",
    async (raw) => {
      const browser = browserFixture()
      browser.replaceStored(raw)
      const tab = browser.tab()
      await startWork(tab)
      expect(tab.getSnapshot().persistence).toBe("temporary")
      expect(browser.write).not.toHaveBeenCalled()
      expect(browser.read()).toBe(raw)
    }
  )

  it("handles blocked storage reads and unavailable locks without writing", async () => {
    const browser = browserFixture()
    const unlocked = createTimerStore({
      ...browser.environment,
      withLock: undefined,
    })
    await startWork(unlocked)
    expect(unlocked.getSnapshot().persistence).toBe("temporary")
    browser.read.mockImplementation(() => {
      throw new Error("Storage denied")
    })
    const blocked = browser.tab()
    await startWork(blocked)
    expect(blocked.getSnapshot().persistence).toBe("temporary")
    expect(browser.write).not.toHaveBeenCalled()
  })

  it("continues after a write failure and reports the prior saved state", async () => {
    const browser = browserFixture()
    const tab = browser.tab()
    const { session } = await startWork(tab)
    browser.write.mockImplementationOnce(() => {
      throw new Error("Storage full")
    })
    await tab.dispatch({ type: "end", sessionId: session.id })
    expect(tab.getSnapshot()).toMatchObject({
      persistence: "last-saved",
      data: { timer: { status: "completed", outcome: "ended" } },
    })
    await tab.refresh()
    expect(browser.write).toHaveBeenCalledTimes(2)
    expect(browser.tab().getSnapshot().data.timer.status).toBe("running")
  })
})
