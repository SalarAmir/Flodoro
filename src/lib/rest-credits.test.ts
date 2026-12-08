import { describe, expect, it } from "vitest"
import {
  REST_CREDIT_THRESHOLD,
  availableBreakMinutes,
  awardRestCredits,
  canRedeemBreak,
  initialRestCredits,
  redeemBreakCredits,
  restoreRestCredits,
} from "./rest-credits"

describe("Rest Credits", () => {
  it.each([
    [20, 6, 2],
    [25, 8, 1],
    [30, 10, 0],
    [37, 12, 1],
    [55, 15, 10],
  ])(
    "converts %i focus minutes to up to %i rest minutes and banks %i RC",
    (focus, minutes, remainder) => {
      const award = awardRestCredits(initialRestCredits, focus)
      expect(award).toMatchObject({ earned: focus, unlocked: true })
      expect(availableBreakMinutes(award.credits.balance)).toBe(minutes)
      expect(
        redeemBreakCredits(award.credits, minutes, 0, "break")
      ).toMatchObject({
        balance: remainder,
        redemptions: 1,
        recentRedemptionIds: ["break"],
      })
    }
  )

  it("only unlocks on a threshold crossing and banks every minute", () => {
    const first = awardRestCredits(initialRestCredits, 14)
    expect(first.unlocked).toBe(false)
    expect(canRedeemBreak(first.credits, 5, 0)).toBe(false)
    const second = awardRestCredits(first.credits, 1)
    expect(second.credits.balance).toBe(REST_CREDIT_THRESHOLD)
    expect(second.unlocked).toBe(true)
    expect(canRedeemBreak(second.credits, 5, 0)).toBe(true)
    expect(awardRestCredits(second.credits, 240).unlocked).toBe(false)
  })

  it("rejects fractional, out-of-range, stale, and already-processed redemptions", () => {
    const { credits } = awardRestCredits(initialRestCredits, 100)
    for (const minutes of [0, 4, 5.5, 16, 25, NaN]) {
      expect(redeemBreakCredits(credits, minutes, 0, "break")).toBeNull()
    }
    const updated = redeemBreakCredits(credits, 5, 0, "break")!
    expect(redeemBreakCredits(updated, 5, 0, "another")).toBeNull()
    expect(redeemBreakCredits(updated, 5, 1, "break")).toBeNull()
    expect(awardRestCredits(updated, -1).credits.balance).toBe(updated.balance)
  })

  it("sanitizes corrupt values and supports only the current economy version", () => {
    expect(restoreRestCredits({ version: 99, balance: 100 })).toBe(
      initialRestCredits
    )
    expect(
      restoreRestCredits({
        version: 1,
        balance: -4,
        redemptions: 0.5,
        recentRedemptionIds: [null, "one", "one", "two"],
      })
    ).toEqual({
      version: 1,
      balance: 0,
      redemptions: 2,
      recentRedemptionIds: ["one", "two"],
    })
  })
})
