import { describe, expect, it } from "vitest"
import {
  awardCompletion,
  equipKeepsake,
  initialProgression,
  levelProgress,
  restoreProgression,
  restoreReceipt,
  totalXp,
  xpForFocus,
  xpForLevel,
} from "./rewards"
import { MAX_MINUTES, type TimerState } from "./timer"

function focus(
  id: string,
  minutes = 25,
  outcome: "elapsed" | "ended" = "elapsed"
): TimerState {
  return {
    status: "completed",
    outcome,
    finishedAt: 2_000_000,
    session: {
      id,
      minutes,
      kind: "work",
      mode: "pausable",
      task: "",
      missionId: "quiet",
      sceneId: "greenhouse",
    },
  }
}

describe("focus progression", () => {
  it("adds a fixed base to the completed duration in whole minutes", () => {
    expect([5, 25, 35, 55, 90].map(xpForFocus)).toEqual([15, 35, 45, 65, 100])
    expect([0, -4, 2.5, Infinity, MAX_MINUTES + 1].map(xpForFocus)).toEqual([
      0, 0, 0, 0, 0,
    ])
  })

  it("starts at Level 1 and increases the cost of each level by 50 XP", () => {
    expect([1, 2, 3, 4, 5].map(xpForLevel)).toEqual([0, 100, 250, 450, 700])
    expect(levelProgress(0)).toEqual({
      level: 1,
      earned: 0,
      required: 100,
      toNext: 100,
    })
    expect(levelProgress(99)).toEqual({
      level: 1,
      earned: 99,
      required: 100,
      toNext: 1,
    })
    expect(levelProgress(100)).toEqual({
      level: 2,
      earned: 0,
      required: 150,
      toNext: 150,
    })
    expect(levelProgress(249)).toEqual({
      level: 2,
      earned: 149,
      required: 150,
      toNext: 1,
    })
    expect(levelProgress(250)).toEqual({
      level: 3,
      earned: 0,
      required: 200,
      toNext: 200,
    })
    expect(levelProgress(495)).toEqual({
      level: 4,
      earned: 45,
      required: 250,
      toNext: 205,
    })
    expect(levelProgress(xpForLevel(500_000) - 1).level).toBe(499_999)
  })

  it("awards a session ID only once even after later distinct focus sessions", () => {
    const first = awardCompletion(initialProgression, focus("first", 40))
    const later = awardCompletion(first.progression, focus("later", 50))
    expect(totalXp(later.progression)).toBe(110)
    expect(awardCompletion(later.progression, focus("first", 45))).toEqual({
      progression: later.progression,
      receipt: null,
    })
  })

  it("keeps lifetime totals after the recent award ledger reaches its limit", () => {
    let progression = initialProgression
    for (let index = 0; index < 120; index++) {
      progression = awardCompletion(
        progression,
        focus("bounded-" + index)
      ).progression
    }
    const restored = restoreProgression(progression)
    expect(restored.completedSessions).toBe(120)
    expect(restored.awardedSessionIds).toHaveLength(100)
    expect(totalXp(restored)).toBe(4200)
    expect(awardCompletion(restored, focus("bounded-119")).receipt).toBeNull()
  })

  it("leaves XP, earned keepsakes, and equipment intact after an early exit or a break", () => {
    const profile = equipKeepsake(
      awardCompletion(initialProgression, focus("first")).progression,
      "leaf"
    )
    const breakResult: TimerState = {
      status: "completed",
      outcome: "elapsed",
      finishedAt: 4_000_000,
      session: {
        id: "break",
        kind: "break",
        minutes: 10,
        mode: "pausable",
        sceneId: "study",
      },
    }
    for (const timer of [
      focus("stopped", 55, "ended"),
      breakResult,
      { status: "idle" } as const,
    ]) {
      expect(awardCompletion(profile, timer)).toEqual({
        progression: profile,
        receipt: null,
      })
    }
  })

  it("selects deterministic keepsakes at completed-session and XP milestones", () => {
    let profile = initialProgression
    const newKeepsakes = []
    for (let index = 1; index <= 8; index++) {
      const reward = awardCompletion(profile, focus("session-" + index))
      profile = reward.progression
      newKeepsakes.push(reward.receipt?.unlockedIds)
    }
    expect(newKeepsakes).toEqual([
      ["leaf"],
      [],
      ["lantern", "prism"],
      [],
      [],
      [],
      ["pennant"],
      ["compass"],
    ])
    expect(totalXp(profile)).toBe(280)
    expect(profile.unlockedIds).toHaveLength(5)
    const long = awardCompletion(initialProgression, focus("long", 250))
    expect(long.receipt).toMatchObject({
      xpGained: 260,
      unlockedIds: ["leaf", "lantern", "compass"],
    })
  })

  it("restores an equipped keepsake and the same receipt from saved progress", () => {
    const timer = focus("restore")
    const reward = awardCompletion(initialProgression, timer)
    const equipped = equipKeepsake(reward.progression, "leaf")
    const restored = restoreProgression(JSON.parse(JSON.stringify(equipped)))
    expect(restored).toEqual(equipped)
    expect(restoreReceipt(reward.receipt, timer, restored)).toEqual(
      reward.receipt
    )
    expect(
      restoreReceipt(reward.receipt, focus("different"), restored)
    ).toBeNull()
    expect(equipKeepsake(restored, "compass")).toBe(restored)
    expect(equipKeepsake(restored, null)).toMatchObject({
      equippedId: null,
      unlockedIds: ["leaf"],
    })
  })
})
