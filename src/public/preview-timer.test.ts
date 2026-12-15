import { afterEach, describe, expect, it, vi } from "vitest"
import { MINUTE_MS } from "@/lib/timer"
import { createPreviewTimer } from "./preview-timer"

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe("standalone public countdown", () => {
  it("restores a paused session in its own storage without changing Flodoro progress", () => {
    const storage = new Map<string, string>()
    const appWrite = vi.fn()
    vi.stubGlobal("window", {
      sessionStorage: {
        getItem: (key: string) => storage.get(key),
        setItem: (key: string, value: string) => storage.set(key, value),
      },
      localStorage: { setItem: appWrite },
    })
    vi.useFakeTimers()
    vi.setSystemTime(1000)
    const timer = createPreviewTimer("random")
    timer.prepare({ min: 37, max: 37 }, false, "study")
    timer.start()
    const active = timer.getSnapshot().data.timer
    if (active.status !== "running") throw Error("Expected a running timer.")
    vi.setSystemTime(31_000)
    timer.dispatch({ type: "pause", sessionId: active.session.id })
    const restored = createPreviewTimer("random")
    expect(restored.getSnapshot().data.timer).toMatchObject({
      status: "paused",
      remainingMs: 37 * MINUTE_MS - 30_000,
      session: { minutes: 37, id: active.session.id, sceneId: "study" },
    })
    expect(createPreviewTimer("study").getSnapshot().data.timer.status).toBe(
      "idle"
    )
    vi.setSystemTime(50_000)
    restored.dispatch({ type: "resume", sessionId: active.session.id })
    restored.prepare({ min: 45, max: 46 }, false, "harbor")
    expect(restored.getSnapshot().data.timer).toMatchObject({
      status: "running",
      deadline: 50_000 + 37 * MINUTE_MS - 30_000,
      session: { minutes: 37 },
    })
    expect(appWrite).not.toHaveBeenCalled()
  })
})
