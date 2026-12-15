import { describe, expect, it } from "vitest"
import {
  durationPreviewFrames,
  durationRevealMs,
  readyDurationKey,
} from "./duration-reveal"
import type { TimerData } from "./timer"

describe("duration reveal presentation", () => {
  it.each([
    { min: 25, max: 55, result: 37 },
    { min: 2, max: 9, result: 9 },
    { min: 117, max: 117, result: 117 },
  ])(
    "keeps all preview values in range and ends on the stored roll ($min–$max)",
    ({ min, max, result }) => {
      const frames = durationPreviewFrames({ min, max }, result)
      expect(
        frames.slice(1).every(({ label }) => {
          const minutes = Number(label)
          return Number.isInteger(minutes) && minutes >= min && minutes <= max
        })
      ).toBe(true)
      expect(
        frames.every(
          ({ until }, index) =>
            until === (frames[index + 1]?.at ?? durationRevealMs)
        )
      ).toBe(true)
      expect(frames.at(-1)?.label).toBe(String(result))
    }
  )

  it("binds a presentation to its ready duration, range and discovery", () => {
    const data: TimerData = {
      timer: {
        status: "ready",
        minutes: 37,
        discovery: { missionId: "glasshouse-key", sceneId: "harbor" },
      },
      preferences: { mode: "pausable", customRange: null },
    }
    const key = readyDurationKey(data)
    expect(key).not.toBeNull()
    expect(readyDurationKey(structuredClone(data))).toBe(key)
    expect(readyDurationKey({ ...data, timer: { status: "idle" } })).toBeNull()
    expect(
      readyDurationKey({ ...data, timer: { status: "ready", minutes: 38 } })
    ).not.toBe(key)
    expect(
      readyDurationKey({
        ...data,
        preferences: { ...data.preferences, customRange: { min: 37, max: 40 } },
      })
    ).not.toBe(key)
  })
})
