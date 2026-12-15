import { describe, expect, it, vi } from "vitest"
import { createTimerStore } from "./timer-store"
import { closedReveal, discover, revealReducer } from "./novelty"
import { initialProgression, totalXp } from "./rewards"
import { MINUTE_MS, workRange, type TimerAction } from "./timer"
import { HISTORY_LIMIT, RECENT_MISSION_LIMIT } from "./history"
import { defaultSettings, migrateSettings } from "./settings"
import { SPECIAL_REST } from "./rest"
import { captureTransition, createAnalytics } from "./analytics"
import { missions, scenes } from "./novelty"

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

function startAction(
  tab: TestTab
): Extract<TimerAction, { type: "start-work" }> {
  const { timer, preferences } = tab.getSnapshot().data
  if (timer.status !== "ready") throw new Error("Expected a revealed duration")
  return {
    type: "start-work",
    minutes: timer.minutes,
    mode: preferences.mode,
    range: workRange(preferences),
    details: {
      task: "Draft notes",
      missionId: "notes",
      sceneId: "study",
      ...timer.discovery,
    },
  }
}

async function startWork(tab: TestTab) {
  await tab.dispatch({ type: "prepare" })
  await tab.dispatch(startAction(tab))
  const { timer } = tab.getSnapshot().data
  if (timer.status !== "running") throw new Error("Expected an active session")
  return timer
}

describe("earned timed rest persistence", () => {
  it("writes one award and one redemption across tabs, then restores the same break", async () => {
    const browser = browserFixture()
    const first = browser.tab()
    await first.dispatch({ type: "set-range", range: { min: 37, max: 37 } })
    const { session } = await startWork(first)
    const second = browser.tab()
    browser.advance(37 * MINUTE_MS)
    await Promise.all([first.refresh(), second.refresh()])

    const before = browser.tab().getSnapshot()
    expect(before.history.map((entry) => entry.id)).toEqual([session.id])
    expect(before.restCredits.balance).toBe(37)
    expect(before.receipt?.credits).toEqual({ earned: 37, unlocked: true })
    expect(before.rest.points).toBe(37)
    const request = {
      type: "start-break",
      minutes: 12,
      redemptions: 0,
      sceneId: "study",
      resultId: session.id,
    } as const
    await Promise.all([first.dispatch(request), second.dispatch(request)])
    const restored = browser.tab()
    const after = restored.getSnapshot()
    expect(after.data.timer).toMatchObject({
      status: "running",
      session: {
        kind: "break",
        minutes: 12,
        restCreditCost: 36,
        sceneId: "study",
      },
    })
    if (after.data.timer.status !== "running")
      throw new Error("Expected a redeemed break")
    const sessionId = after.data.timer.session.id
    expect(after.restCredits).toMatchObject({
      balance: 1,
      redemptions: 1,
      recentRedemptionIds: [sessionId],
    })
    expect(after.progression).toEqual(before.progression)
    await restored.dispatch({ type: "reset", sessionId })
    expect(restored.getSnapshot().data.timer).toBe(after.data.timer)
    await restored.dispatch({ type: "end", sessionId })
    await restored.dispatch({ type: "acknowledge", sessionId })
    await restored.dispatch({ ...request, resultId: undefined })
    expect(restored.getSnapshot().data.timer.status).toBe("idle")
    expect(restored.getSnapshot().restCredits).toEqual(after.restCredits)
    expect(restored.getSnapshot().history).toEqual(before.history)
  })

  it("rejects unauthorized actions and preserves credits on failed writes", async () => {
    const browser = browserFixture()
    const tab = browser.tab()
    const { session } = await startWork(tab)
    const request = {
      type: "start-break",
      minutes: 5,
      sceneId: "harbor",
      redemptions: 0,
    } as const
    await tab.dispatch(request)
    expect(tab.getSnapshot().data.timer.status).toBe("running")
    await tab.dispatch({ type: "end", sessionId: session.id })
    expect(tab.getSnapshot().restCredits.balance).toBe(0)
    await tab.dispatch({ type: "acknowledge", sessionId: session.id })
    const work = await startWork(tab)
    browser.advance(25 * MINUTE_MS)
    await tab.refresh()
    const before = browser.read()
    const redeemed = { ...request, resultId: work.session.id }
    await tab.dispatch({ ...redeemed, minutes: 9 })
    expect(browser.read()).toBe(before)
    browser.write.mockImplementationOnce(() => {
      throw new Error("Storage unavailable")
    })
    await tab.dispatch(redeemed)
    expect(tab.getSnapshot().data.timer.status).toBe("completed")
    expect(tab.getSnapshot().restCredits.balance).toBe(25)
    expect(browser.read()).toBe(before)
    await browser.tab().dispatch(redeemed)
    expect(browser.tab().getSnapshot().restCredits.balance).toBe(10)
  })

  it("migrates only deduplicated historical completions with an award witness", async () => {
    const browser = browserFixture()
    const tab = browser.tab()
    await startWork(tab)
    browser.advance(25 * MINUTE_MS)
    await tab.refresh()
    const legacy = JSON.parse(browser.read()!)
    const [completed] = legacy.history
    legacy.version = 2
    delete legacy.restCredits
    delete legacy.receipt.credits
    legacy.history.push(
      completed,
      { ...completed, id: "unverified" },
      {
        ...completed,
        id: "ended",
        outcome: "ended",
      }
    )
    browser.replaceStored(JSON.stringify(legacy))
    const first = browser.tab()
    const second = browser.tab()
    expect(first.getSnapshot().restCredits.balance).toBe(25)
    await Promise.all([
      first.dispatch({ type: "visit" }),
      second.dispatch({ type: "visit" }),
    ])
    expect(JSON.parse(browser.read()!).version).toBe(3)
    expect(browser.tab().getSnapshot().restCredits.balance).toBe(25)
    expect(browser.tab().getSnapshot().rest).toEqual(legacy.rest)

    legacy.history = []
    browser.replaceStored(JSON.stringify(legacy))
    expect(browser.tab().getSnapshot().restCredits.balance).toBe(0)
    expect(totalXp(browser.tab().getSnapshot().progression)).toBeGreaterThan(0)
  })

  it("grandfathers a legacy 25-minute active ordinary break without charging it", async () => {
    const browser = browserFixture()
    const original = {
      version: 2,
      preferences: {},
      timer: {
        status: "running",
        session: {
          id: "legacy",
          kind: "break",
          minutes: 25,
          mode: "pausable",
          sceneId: "harbor",
          startedAt: 1_000_000,
        },
        deadline: 1_000_000 + 25 * MINUTE_MS,
        runStartRemainingMs: 25 * MINUTE_MS,
      },
    }
    browser.replaceStored(JSON.stringify(original))
    const tab = browser.tab()
    expect(tab.getSnapshot().data.timer).toMatchObject(original.timer)
    await tab.dispatch({ type: "visit" })
    expect(tab.getSnapshot().restCredits.balance).toBe(0)
    browser.advance(25 * MINUTE_MS)
    await tab.refresh()
    expect(tab.getSnapshot().data.timer).toMatchObject({
      status: "completed",
      outcome: "elapsed",
    })
    expect(tab.getSnapshot().restCredits.redemptions).toBe(0)
  })

  it("keeps Special Rest and lifetime XP independent from Rest Credit spending", async () => {
    const browser = browserFixture()
    const tab = browser.tab()
    await tab.dispatch({ type: "set-range", range: { min: 100, max: 100 } })
    const { session } = await startWork(tab)
    browser.advance(100 * MINUTE_MS)
    await tab.refresh()
    const before = tab.getSnapshot()
    await tab.dispatch({
      type: "start-rest",
      redemptions: 0,
      resultId: session.id,
    })
    const after = browser.tab().getSnapshot()
    expect(after.data.timer).toMatchObject({
      status: "running",
      session: {
        kind: "break",
        variant: "retreat",
        minutes: 20,
        sceneId: SPECIAL_REST.sceneId,
      },
    })
    expect(after.rest).toMatchObject({ points: 0, tokens: 0, redemptions: 1 })
    expect(after.restCredits).toEqual(before.restCredits)
    expect(after.progression).toEqual(before.progression)
  })

  it("swaps a ready draft to a compatible environment without redrawing or changing an active session", async () => {
    const browser = browserFixture()
    const tab = browser.tab()
    await tab.dispatch({
      type: "prepare",
      discovery: { missionId: "glasshouse", sceneId: "greenhouse" },
    })
    const ready = tab.getSnapshot().data.timer
    await tab.dispatch({
      type: "settings",
      changes: { preferredSceneId: "study" },
    })
    const newReady = tab.getSnapshot().data.timer
    expect(newReady).toMatchObject({
      status: "ready",
      discovery: { sceneId: "study" },
    })
    if (ready.status !== "ready" || newReady.status !== "ready")
      throw new Error("Expected a ready draft")
    expect(newReady.minutes).toBe(ready.minutes)
    expect(browser.random).toHaveBeenCalledTimes(1)
    expect(
      missions.find((mission) => mission.id === newReady.discovery?.missionId)
        ?.sceneIds
    ).toContain("study")
    await tab.dispatch(startAction(tab))
    const active = tab.getSnapshot().data.timer
    await tab.dispatch({
      type: "settings",
      changes: { preferredSceneId: "harbor" },
    })
    const restored = browser.tab().getSnapshot()
    expect(restored.data.timer).toEqual(active)
    expect(restored.settings.preferredSceneId).toBe("harbor")
  })
})

describe("timer analytics transitions", () => {
  function trackingFixture() {
    const browser = browserFixture()
    const capture = vi.fn<ReturnType<typeof createAnalytics>["capture"]>()
    const analytics = {
      capture,
      onSessionStart: (properties) =>
        capture("focus_session_started", properties),
      onSessionComplete: (properties) =>
        capture("focus_session_completed", properties),
    } satisfies Parameters<typeof captureTransition>[0]
    const tab = () =>
      createTimerStore({
        ...browser.environment,
        onCommit: ({ analyticsConsent }, transition) => {
          if (analyticsConsent === "granted" && transition)
            captureTransition(analytics, transition)
        },
      })
    return { ...browser, tab, capture }
  }

  it("tracks only accepted rerolls, starts, controls, and early exit with default work settings", async () => {
    const { tab: openTab, capture } = trackingFixture()
    const tab = openTab()
    const selection = { missionId: missions[0].id, sceneId: scenes[0].id }
    await tab.dispatch({
      type: "settings",
      changes: { analyticsConsent: "granted" },
    })
    await tab.dispatch({ type: "reroll" })
    await tab.dispatch({ type: "prepare", discovery: selection })
    await tab.dispatch({ type: "reroll" })
    const start = startAction(tab)
    await tab.dispatch({
      ...start,
      details: { ...start.details, ...selection },
    })
    const { timer } = tab.getSnapshot().data
    if (timer.status !== "running") throw new Error("Expected work to start")
    const sessionId = timer.session.id
    await tab.dispatch(start)
    await tab.dispatch({ type: "reroll" })
    await tab.dispatch({ type: "pause", sessionId })
    await tab.dispatch({ type: "pause", sessionId })
    await tab.dispatch({ type: "resume", sessionId })
    await tab.dispatch({ type: "end", sessionId })
    await tab.dispatch({ type: "end", sessionId })
    await tab.refresh()
    const properties = {
      selected_duration_minutes: start.minutes,
      duration_range_min: 25,
      duration_range_max: 55,
      range_type: "default",
      pause_policy: "pausable",
      mission_id: selection.missionId,
      theme_id: selection.sceneId,
    }
    expect(capture.mock.calls).toEqual([
      ["mission_rerolled", properties],
      ["focus_session_started", properties],
      ["focus_session_paused", properties],
      ["focus_session_resumed", properties],
      [
        "focus_session_ended_early",
        { ...properties, session_outcome: "ended_early" },
      ],
    ])
  })

  it("counts one expired custom unpausable session and keepsake across tabs and reloads", async () => {
    const { tab: openTab, capture, advance } = trackingFixture()
    const tab = openTab()
    await tab.dispatch({
      type: "settings",
      changes: { analyticsConsent: "granted" },
    })
    await tab.dispatch({ type: "set-range", range: { min: 17, max: 24 } })
    await tab.dispatch({ type: "set-mode", mode: "unpausable" })
    const { deadline, session } = await startWork(tab)
    await tab.dispatch({ type: "pause", sessionId: session.id })
    advance(deadline)
    await Promise.all([tab.refresh(), openTab().refresh(), openTab().refresh()])
    await openTab().refresh()
    await tab.dispatch({
      type: "start-break",
      minutes: 5,
      sceneId: scenes[0].id,
      resultId: session.id,
      redemptions: 0,
    })
    expect(capture.mock.calls.map(([event]) => event)).toEqual([
      "focus_session_started",
      "focus_session_completed",
      "reward_unlocked",
      "break_started",
    ])
    expect(capture.mock.calls[1][1]).toMatchObject({
      selected_duration_minutes: 17,
      duration_range_min: 17,
      duration_range_max: 24,
      range_type: "custom",
      pause_policy: "unpausable",
      session_outcome: "completed",
    })
    expect(capture.mock.calls[2][1]).toMatchObject({ reward_id: "leaf" })
    expect(capture.mock.calls[3][1]).toEqual({
      selected_duration_minutes: 5,
      theme_id: scenes[0].id,
    })
  })

  it("marks a Special Rest unlock once and identifies the confirmed retreat separately", async () => {
    const { tab: openTab, capture, advance } = trackingFixture()
    const tab = openTab()
    await tab.dispatch({
      type: "settings",
      changes: { analyticsConsent: "granted" },
    })
    await tab.dispatch({ type: "set-range", range: { min: 103, max: 103 } })
    const { session } = await startWork(tab)
    advance(103 * MINUTE_MS)
    const second = openTab()
    await Promise.all([tab.refresh(), second.refresh()])
    const redeem = {
      type: "start-rest",
      resultId: session.id,
      redemptions: 0,
    } as const
    await Promise.all([tab.dispatch(redeem), second.dispatch(redeem)])
    const completion = capture.mock.calls.filter(
      ([event]) => event === "focus_session_completed"
    )
    expect(completion).toHaveLength(1)
    expect(completion[0][1]).toMatchObject({ special_rest_unlocked: true })
    expect(
      capture.mock.calls.filter(([event]) => event === "break_started")
    ).toEqual([
      [
        "break_started",
        {
          selected_duration_minutes: SPECIAL_REST.minutes,
          theme_id: SPECIAL_REST.sceneId,
        },
      ],
    ])
  })

  it("persists denial and resets the privacy choice with local data", async () => {
    const { tab: openTab, capture } = trackingFixture()
    const tab = openTab()
    await tab.dispatch({
      type: "settings",
      changes: { analyticsConsent: "granted" },
    })
    const second = openTab()
    expect(second.getSnapshot().settings.analyticsConsent).toBe("granted")
    await tab.dispatch({
      type: "settings",
      changes: { analyticsConsent: "declined" },
    })
    await startWork(second)
    expect(capture).not.toHaveBeenCalled()
    expect(second.getSnapshot().settings.analyticsConsent).toBe("declined")
    await second.dispatch({ type: "clear-data" })
    expect(openTab().getSnapshot().settings.analyticsConsent).toBe("unset")
  })
})

describe("timer persistence", () => {
  it("awards Rest Progress for arbitrary integer minutes, carries it forward and persists multiple tokens", async () => {
    const browser = browserFixture()
    const tab = browser.tab()
    for (const [minutes, points, tokens] of [
      [32, 32, 0],
      [41, 73, 0],
      [38, 11, 1],
      [240, 51, 3],
    ] as const) {
      await tab.dispatch({
        type: "set-range",
        range: { min: minutes, max: minutes },
      })
      const { session } = await startWork(tab)
      const before = tab.getSnapshot().rest
      browser.advance(minutes * MINUTE_MS)
      await Promise.all([tab.refresh(), browser.tab().refresh()])
      const reopened = browser.tab().getSnapshot()
      expect(reopened.rest).toEqual({ points, tokens, redemptions: 0 })
      expect(reopened.receipt?.rest).toEqual({
        before: before.points,
        earned: minutes,
        points,
        tokens: tokens - before.tokens,
      })
      await tab.dispatch({ type: "acknowledge", sessionId: session.id })
    }
    expect(totalXp(tab.getSnapshot().progression)).toBe(391)
  })

  it("consumes a Rest token once across tabs, restores the retreat and rejects a stale confirmation", async () => {
    const browser = browserFixture()
    const first = browser.tab()
    await first.dispatch({ type: "set-range", range: { min: 201, max: 201 } })
    const { session } = await startWork(first)
    browser.advance(201 * MINUTE_MS)
    await first.refresh()
    expect(first.getSnapshot().rest).toEqual({
      points: 1,
      tokens: 2,
      redemptions: 0,
    })
    await first.dispatch({ type: "acknowledge", sessionId: session.id })
    const second = browser.tab()
    const confirm = { type: "start-rest", redemptions: 0 } as const
    await Promise.all([first.dispatch(confirm), second.dispatch(confirm)])
    const restored = browser.tab()
    const { timer } = restored.getSnapshot().data
    expect(timer).toMatchObject({
      status: "running",
      session: {
        kind: "break",
        variant: "retreat",
        minutes: SPECIAL_REST.minutes,
        sceneId: SPECIAL_REST.sceneId,
      },
    })
    if (timer.status !== "running") throw new Error("Expected active retreat")
    expect(restored.getSnapshot().rest).toEqual({
      points: 1,
      tokens: 1,
      redemptions: 1,
    })
    const sessionId = timer.session.id
    await restored.dispatch({ type: "end", sessionId })
    await restored.dispatch({ type: "acknowledge", sessionId })
    await first.dispatch(confirm)
    expect(first.getSnapshot().data.timer.status).toBe("idle")
    expect(first.getSnapshot().rest.tokens).toBe(1)
    expect(totalXp(first.getSnapshot().progression)).toBe(211)
  })

  it("requires earned credits and does not award progression for ordinary breaks", async () => {
    const browser = browserFixture()
    const tab = browser.tab()
    await tab.dispatch({ type: "start-rest", redemptions: 0 })
    expect(tab.getSnapshot().data.timer.status).toBe("idle")
    await tab.dispatch({
      type: "start-break",
      minutes: 5,
      sceneId: "harbor",
      redemptions: 0,
    })
    expect(tab.getSnapshot().data.timer.status).toBe("idle")
    const { session } = await startWork(tab)
    browser.advance(25 * MINUTE_MS)
    await tab.refresh()
    const xp = totalXp(tab.getSnapshot().progression)
    await tab.dispatch({
      type: "start-break",
      minutes: 8,
      sceneId: "harbor",
      redemptions: 0,
      resultId: session.id,
    })
    expect(tab.getSnapshot().data.timer).toMatchObject({
      status: "running",
      session: { kind: "break", minutes: 8 },
    })
    browser.advance(8 * MINUTE_MS)
    await tab.refresh()
    expect(tab.getSnapshot().rest).toEqual({
      points: 25,
      tokens: 0,
      redemptions: 0,
    })
    expect(totalXp(tab.getSnapshot().progression)).toBe(xp)
    expect(tab.getSnapshot().restCredits.balance).toBe(1)
  })

  it("keeps a token when storage rejects the confirmed redemption", async () => {
    const browser = browserFixture()
    const tab = browser.tab()
    await tab.dispatch({ type: "set-range", range: { min: 100, max: 100 } })
    const { session } = await startWork(tab)
    browser.advance(100 * MINUTE_MS)
    await tab.refresh()
    browser.write.mockImplementationOnce(() => {
      throw new Error("Storage full")
    })
    await tab.dispatch({
      type: "start-rest",
      redemptions: 0,
      resultId: session.id,
    })
    expect(tab.getSnapshot().data.timer.status).toBe("completed")
    expect(browser.tab().getSnapshot().rest.tokens).toBe(1)
    await tab.dispatch({
      type: "start-rest",
      redemptions: 0,
      resultId: session.id,
    })
    expect(tab.getSnapshot().rest).toEqual({
      points: 0,
      tokens: 1,
      redemptions: 0,
    })
  })

  it("restores ambient preferences independently of appearance and completion alerts", async () => {
    const browser = browserFixture()
    const ambient = {
      enabled: true,
      muted: true,
      volume: 17,
      selection: "orbit",
    } as const
    await browser.tab().dispatch({
      type: "settings",
      changes: { ambient, preferredSceneId: "harbor" },
    })
    expect(browser.tab().getSnapshot().settings).toMatchObject({
      ambient,
      sound: false,
      preferredSceneId: "harbor",
    })
  })
  it("restores pause and range preferences with the unstarted draw", async () => {
    const browser = browserFixture()
    const tab = browser.tab()
    await tab.dispatch({ type: "set-mode", mode: "unpausable" })
    await tab.dispatch({ type: "set-range", range: { min: 12, max: 24 } })
    await tab.dispatch({ type: "prepare" })
    expect(tab.getSnapshot().data.timer).toEqual({
      status: "ready",
      minutes: 12,
    })
    expect(browser.write).toHaveBeenCalledTimes(3)
    const reopened = browser.tab()
    expect(reopened.getSnapshot().data).toEqual({
      preferences: { mode: "unpausable", customRange: { min: 12, max: 24 } },
      timer: { status: "ready", minutes: 12 },
    })
    expect(browser.random).toHaveBeenCalledTimes(1)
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
    expect(browser.write).toHaveBeenCalledTimes(4)
  })

  it("keeps a saved session above the new custom range cap", async () => {
    const browser = browserFixture()
    const startedAt = browser.environment.now()
    const minutes = 245
    const session = {
      kind: "work",
      id: "legacy-session",
      startedAt,
      minutes,
      mode: "pausable",
      task: "Draft",
      missionId: "quiet",
      sceneId: "greenhouse",
    }
    browser.replaceStored(
      JSON.stringify({
        version: 2,
        preferences: { mode: "pausable", customRange: { min: 245, max: 250 } },
        timer: {
          status: "running",
          session,
          deadline: startedAt + minutes * MINUTE_MS,
          runStartRemainingMs: minutes * MINUTE_MS,
        },
      })
    )
    const restored = browser.tab()
    expect(restored.getSnapshot().data.preferences.customRange).toBeNull()
    expect(restored.getSnapshot().data.timer).toMatchObject({
      status: "running",
      session,
    })
    browser.advance(minutes * MINUTE_MS)
    await restored.refresh()
    expect(totalXp(restored.getSnapshot().progression)).toBe(minutes + 10)
    expect(browser.tab().getSnapshot().history[0]).toMatchObject({ minutes })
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
      const { progression, receipt } = tab.getSnapshot()
      expect(totalXp(progression)).toBe(35)
      expect(progression.awardedSessionIds).toEqual([session.id])
      expect(receipt).toEqual({
        sessionId: session.id,
        xpBefore: 0,
        credits: { earned: 25, unlocked: true },
        xpGained: 35,
        unlockedIds: ["leaf"],
        rest: { before: 0, earned: 25, points: 25, tokens: 0 },
      })
    }
    expect(browser.write).toHaveBeenCalledTimes(3)
    await first.dispatch({ type: "acknowledge", sessionId: session.id })
    await second.dispatch({ type: "end", sessionId: session.id })
    expect(browser.tab().getSnapshot().data.timer.status).toBe("idle")
    expect(browser.tab().getSnapshot().receipt).toBeNull()
    expect(totalXp(browser.tab().getSnapshot().progression)).toBe(35)
    expect(browser.write).toHaveBeenCalledTimes(4)
  })

  it("records elapsed focus atomically even if the same command starts a break", async () => {
    const browser = browserFixture()
    const tab = browser.tab()
    const { session } = await startWork(tab)
    browser.advance(25 * MINUTE_MS)
    await tab.dispatch({
      type: "start-break",
      sceneId: "study",
      minutes: 5,
      resultId: session.id,
      redemptions: 0,
    })
    const next = browser.tab().getSnapshot()
    expect(next.data.timer).toMatchObject({
      status: "running",
      session: { kind: "break" },
    })
    expect(next.receipt).toBeNull()
    expect(totalXp(next.progression)).toBe(35)
    expect(browser.write).toHaveBeenCalledTimes(3)
    browser.advance(5 * MINUTE_MS)
    await tab.refresh()
    expect(tab.getSnapshot().receipt).toBeNull()
    expect(totalXp(tab.getSnapshot().progression)).toBe(35)
  })

  it("persists earned equipment across reload, early exit, and a later session", async () => {
    const browser = browserFixture()
    const tab = browser.tab()
    const { session } = await startWork(tab)
    browser.advance(25 * MINUTE_MS)
    await tab.refresh()
    await tab.dispatch({ type: "acknowledge", sessionId: session.id })
    await tab.dispatch({ type: "equip-keepsake", id: "compass" })
    expect(tab.getSnapshot().progression.equippedId).toBeNull()
    await tab.dispatch({ type: "equip-keepsake", id: "leaf" })
    const reopened = browser.tab()
    expect(reopened.getSnapshot().progression).toMatchObject({
      equippedId: "leaf",
      unlockedIds: ["leaf"],
      focusMinutes: 25,
    })
    const next = await startWork(reopened)
    browser.advance(MINUTE_MS)
    await reopened.dispatch({ type: "end", sessionId: next.session.id })
    const ended = browser.tab().getSnapshot()
    expect(ended.data.timer).toMatchObject({
      status: "completed",
      outcome: "ended",
    })
    expect(ended.receipt).toBeNull()
    expect(totalXp(ended.progression)).toBe(35)
    expect(ended.progression.equippedId).toBe("leaf")
    expect(ended.rest).toEqual({ points: 25, tokens: 0, redemptions: 0 })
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
    expect(browser.write).toHaveBeenCalledTimes(3)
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

  it("restores previous version-one sessions and infers novelty history without rewriting them", async () => {
    const browser = browserFixture()
    const session = {
      id: "pre-novelty",
      kind: "work",
      mode: "unpausable",
      task: "Outline",
      minutes: 25,
      missionId: "lantern",
      sceneId: "harbor",
    }
    const stored = {
      version: 1,
      preferences: { customRange: null, mode: "unpausable" },
      timer: {
        status: "running",
        session,
        deadline: 2_500_000,
        runStartRemainingMs: 25 * MINUTE_MS,
      },
    }
    browser.replaceStored(JSON.stringify(stored))
    const tab = browser.tab()
    await tab.refresh()
    expect(tab.getSnapshot()).toMatchObject({
      data: { timer: stored.timer, preferences: stored.preferences },
      lastStarted: { missionId: "lantern", sceneId: "harbor" },
    })
    expect(browser.write).not.toHaveBeenCalled()
  })

  it("opens an already terminal result from before reward tracking without inventing history", async () => {
    const browser = browserFixture()
    const stored = {
      version: 1,
      preferences: { customRange: null, mode: "pausable" },
      timer: {
        status: "completed",
        outcome: "elapsed",
        finishedAt: 1_000_000,
        session: {
          id: "old-result",
          kind: "work",
          mode: "pausable",
          task: "",
          minutes: 25,
          missionId: "quiet",
          sceneId: "greenhouse",
        },
      },
    }
    browser.replaceStored(JSON.stringify(stored))
    const restored = browser.tab()
    await restored.refresh()
    expect(restored.getSnapshot()).toMatchObject({
      data: { timer: stored.timer },
      progression: initialProgression,
      receipt: null,
    })
    expect(browser.write).not.toHaveBeenCalled()
  })

  it("keeps a reveal and its latest duration paired as an immutable, reloadable work session", async () => {
    const browser = browserFixture()
    const tab = browser.tab()
    await tab.dispatch({ type: "set-range", range: { min: 12, max: 24 } })
    const discovery = discover({
      lastStarted: null,
      preferredSceneId: "study",
      random: () => 0,
    })
    const ids = { missionId: discovery.mission.id, sceneId: discovery.scene.id }
    await tab.dispatch({ type: "prepare", discovery: ids })
    const reveal = revealReducer(closedReveal, {
      type: "show",
      discovery,
      key: "ready",
      kind: "mission",
    })
    expect(revealReducer(reveal, { type: "settle" })).toEqual({
      phase: "revealed",
      discovery,
    })
    expect(tab.getSnapshot().lastStarted).toBeNull()
    expect(startAction(tab).minutes).toBe(12)
    browser.random.mockReturnValueOnce(0.999)
    await tab.dispatch({ type: "reroll" })
    const reopened = browser.tab()
    await reopened.refresh()
    expect(reopened.getSnapshot().data.timer).toEqual({
      status: "ready",
      minutes: 24,
      discovery: ids,
    })
    const start = startAction(reopened)
    expect(start.minutes).toBe(24)
    await tab.dispatch({ ...start, details: { ...start.details, ...ids } })
    const active = tab.getSnapshot().data.timer
    if (active.status !== "running")
      throw new Error("Expected an active work session")
    const sessionId = active.session.id
    expect(active.session).toMatchObject({
      ...ids,
      minutes: 24,
      mode: "pausable",
    })
    expect(tab.getSnapshot().lastStarted).toEqual(ids)
    await tab.dispatch({ type: "pause", sessionId })
    await tab.dispatch({ type: "prepare" })
    await tab.dispatch({ type: "reroll" })
    await tab.dispatch(start)
    const restored = browser.tab()
    expect(restored.getSnapshot().data.timer).toMatchObject({
      status: "paused",
      session: active.session,
    })
    expect(restored.getSnapshot().lastStarted).toEqual(ids)
    expect(browser.random).toHaveBeenCalledTimes(2)
    await restored.dispatch({ type: "end", sessionId })
    await restored.dispatch({ type: "acknowledge", sessionId })
    expect(browser.tab().getSnapshot().lastStarted).toEqual(ids)
    await restored.dispatch({ type: "prepare" })
    await restored.dispatch({
      type: "start-break",
      minutes: 5,
      sceneId: "harbor",
      redemptions: 0,
    })
    expect(browser.tab().getSnapshot().lastStarted).toEqual(ids)
  })

  it.each(["not valid JSON", '{"version":91}'])(
    "keeps an unreadable snapshot intact and works in memory (%s)",
    async (raw) => {
      const browser = browserFixture()
      browser.replaceStored(raw)
      const tab = browser.tab()
      await startWork(tab)
      expect(tab.getSnapshot().persistence).toBe("last-saved")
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
    expect(browser.write).toHaveBeenCalledTimes(3)
    expect(browser.tab().getSnapshot().data.timer.status).toBe("running")
  })

  it("records a first visit and restores appearance, alerts and break preferences", async () => {
    const browser = browserFixture()
    const tab = browser.tab()
    expect(tab.getSnapshot()).toMatchObject({
      settings: defaultSettings,
      history: [],
      visited: false,
    })
    await tab.dispatch({ type: "visit" })
    const changes = {
      theme: "dark",
      motion: "full",
      breakMinutes: 15,
      sound: true,
      volume: 25,
      notifications: true,
      preferredSceneId: "study",
      quietMode: true,
    } as const
    await tab.dispatch({ type: "settings", changes })
    expect(browser.tab().getSnapshot()).toMatchObject({
      settings: changes,
      visited: true,
    })
    expect(JSON.parse(browser.read()!).version).toBe(3)
  })

  it("migrates version one preferences and compacts the old ledger without changing lifetime totals", async () => {
    const browser = browserFixture()
    const removeLegacy = vi.fn()
    const profile = {
      focusMinutes: 3000,
      awardedSessionIds: Array.from({ length: 120 }, (_, n) => "old-" + n),
      unlockedIds: ["leaf"],
      equippedId: "leaf",
    }
    browser.replaceStored(
      JSON.stringify({
        version: 1,
        progression: profile,
        lastStarted: { missionId: "notes", sceneId: "study" },
      })
    )
    const tab = createTimerStore({
      ...browser.environment,
      removeLegacy,
      legacy: () => ({
        settings: migrateSettings("dark", "true", '{"quietMode":true}'),
        visited: true,
      }),
    })
    await tab.dispatch({ type: "visit" })
    const reopened = browser.tab().getSnapshot()
    expect(reopened).toMatchObject({
      settings: { theme: "dark", motion: "reduce", quietMode: true },
      progression: { completedSessions: 120, equippedId: "leaf" },
      visited: true,
    })
    expect(reopened.progression.awardedSessionIds).toHaveLength(100)
    expect(totalXp(reopened.progression)).toBe(4200)
    expect(reopened.recentMissions).toEqual([
      { missionId: "notes", sceneId: "study" },
    ])
    expect(removeLegacy).toHaveBeenCalledOnce()
  })

  it("ignores incomplete active data and invalid individual preferences", () => {
    const browser = browserFixture()
    browser.replaceStored(
      JSON.stringify({
        version: 2,
        preferences: { customRange: { min: 21, max: 241 }, mode: false },
        timer: { status: "running", session: { id: "invalid" } },
        settings: {
          theme: "dark",
          volume: 135,
          motion: "invalid",
          breakMinutes: 11.5,
          preferredSceneId: "missing",
        },
        history: [{ id: "incomplete", sceneId: "study", minutes: 25 }],
      })
    )
    expect(browser.tab().getSnapshot()).toMatchObject({
      data: {
        timer: { status: "idle" },
        preferences: { customRange: null, mode: "pausable" },
      },
      settings: {
        theme: "dark",
        volume: 100,
        motion: "system",
        breakMinutes: 5,
        preferredSceneId: null,
      },
      history: [],
    })
  })

  it("keeps bounded, task-free history and counts completed sessions separately from early exits", async () => {
    const browser = browserFixture()
    const tab = browser.tab()
    for (let index = 0; index < HISTORY_LIMIT + 6; index++) {
      const { session, deadline } = await startWork(tab)
      expect(session.startedAt).toBe(deadline - 25 * MINUTE_MS)
      if (index % 2 === 0) {
        browser.advance(25 * MINUTE_MS)
        await tab.refresh()
      } else {
        await tab.dispatch({ type: "end", sessionId: session.id })
      }
      await tab.dispatch({ type: "acknowledge", sessionId: session.id })
    }
    const restored = browser.tab().getSnapshot()
    expect(restored.history).toHaveLength(HISTORY_LIMIT)
    expect(restored.recentMissions).toHaveLength(RECENT_MISSION_LIMIT)
    expect(restored.history[0]).toMatchObject({
      id: "session-56",
      outcome: "ended",
      minutes: 25,
    })
    expect(restored.history[1]).toMatchObject({ outcome: "elapsed" })
    expect(restored.history[0]).not.toHaveProperty("task")
    expect(restored.progression.completedSessions).toBe(28)
    expect(totalXp(restored.progression)).toBe(980)
  })

  it("clears stored progress and rejects a stale Start from another tab", async () => {
    const browser = browserFixture()
    const first = browser.tab()
    await first.dispatch({ type: "settings", changes: { theme: "dark" } })
    const { session } = await startWork(first)
    browser.advance(25 * MINUTE_MS)
    await first.refresh()
    await first.dispatch({ type: "acknowledge", sessionId: session.id })
    const second = browser.tab()
    await second.dispatch({ type: "prepare" })
    const stale = startAction(second)
    await first.dispatch({ type: "clear-data" })
    await second.dispatch(stale)
    const restored = browser.tab().getSnapshot()
    expect(restored).toMatchObject({
      data: { timer: { status: "idle" } },
      settings: defaultSettings,
      progression: initialProgression,
      history: [],
      recentMissions: [],
      receipt: null,
    })
    expect(second.getSnapshot().data.timer.status).toBe("idle")
    expect(second.getSnapshot().generation).toBe(restored.generation)
    expect(restored.generation).not.toBe("")
  })

  it("clears an unreadable snapshot only on explicit clear", async () => {
    const browser = browserFixture()
    browser.replaceStored('{"version":91}')
    const tab = browser.tab()
    await tab.refresh()
    expect(browser.read()).toBe('{"version":91}')
    await tab.dispatch({ type: "clear-data" })
    expect(tab.getSnapshot().persistence).toBeNull()
    expect(JSON.parse(browser.read()!).version).toBe(3)
  })

  it("does not award a shared completion when it cannot write the result", async () => {
    const browser = browserFixture()
    const writer = browser.tab()
    await startWork(writer)
    const unlocked = createTimerStore({
      ...browser.environment,
      withLock: undefined,
    })
    browser.advance(25 * MINUTE_MS)
    await unlocked.refresh()
    expect(totalXp(unlocked.getSnapshot().progression)).toBe(0)
    browser.write.mockImplementationOnce(() => {
      throw new Error("Quota exceeded")
    })
    await writer.refresh()
    expect(writer.getSnapshot()).toMatchObject({
      receipt: null,
      persistence: "last-saved",
      data: { timer: { status: "completed" } },
    })
    expect(totalXp(writer.getSnapshot().progression)).toBe(0)
    const recovered = browser.tab()
    await recovered.refresh()
    expect(totalXp(recovered.getSnapshot().progression)).toBe(35)
  })
})
