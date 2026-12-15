import { describe, expect, it } from "vitest"
import {
  calculatePomodoros,
  generateStudySchedule,
  scheduleText,
} from "./planning"

describe("Pomodoro calculator", () => {
  it("counts only breaks between sessions and uses the long-break cadence", () => {
    const plan = calculatePomodoros(145, 25, 5, 2, 15)
    expect(plan).toMatchObject({
      sessions: 4,
      focusMinutes: 100,
      breakMinutes: 25,
      remaining: 20,
    })
    expect(plan?.blocks.at(-1)?.kind).toBe("focus")
    expect(
      plan?.blocks.find((block) => block.label === "Long break")?.minutes
    ).toBe(15)
  })

  it("handles an exact fit, zero breaks, too little time, and bad inputs", () => {
    expect(calculatePomodoros(55, 25, 5, 0, 0)?.remaining).toBe(0)
    expect(calculatePomodoros(50, 25, 0, 0, 0)?.sessions).toBe(2)
    expect(calculatePomodoros(24, 25, 5, 0, 0)).toMatchObject({
      sessions: 0,
      remaining: 24,
    })
    expect(calculatePomodoros(60, 0, 5, 0, 0)).toBeNull()
    expect(calculatePomodoros(60, 25, 5, 2, -1)).toBeNull()
    expect(calculatePomodoros(60.5, 25, 5, 0, 0)).toBeNull()
  })
})

describe("study schedule", () => {
  it("rotates subjects and keeps time in range and within the budget", () => {
    const plan = generateStudySchedule(
      100,
      3,
      { min: 17, max: 23 },
      5,
      () => 0.999,
      1
    )!
    const focus = plan.blocks.filter((block) => block.kind === "focus")
    expect(focus.slice(0, 3).map((block) => block.label)).toEqual([
      "Subject 2",
      "Subject 3",
      "Subject 1",
    ])
    expect(
      focus.every((block) => block.minutes >= 17 && block.minutes <= 23)
    ).toBe(true)
    expect(plan.focusMinutes + plan.breakMinutes + plan.remaining).toBe(100)
    expect(plan.blocks.at(-1)?.kind).toBe("focus")
    expect(scheduleText(plan)).toContain("0–23 min · Subject 2")
  })

  it("leaves spare time rather than scheduling an impossible block", () => {
    expect(
      generateStudySchedule(9, 2, { min: 10, max: 20 }, 0, () => 0)?.remaining
    ).toBe(9)
    expect(
      generateStudySchedule(60, 0, { min: 10, max: 20 }, 0, () => 0)
    ).toBeNull()
    expect(
      generateStudySchedule(60, 2, { min: 20, max: 10 }, 0, () => 0)
    ).toBeNull()
  })
})
