export const REST_CREDITS = {
  schemaVersion: 1,
  perFocusMinute: 1,
  perBreakMinute: 3,
  minBreakMinutes: 5,
  maxBreakMinutes: 15,
  redemptionHistoryLimit: 100,
} as const

export const REST_CREDIT_THRESHOLD =
  REST_CREDITS.minBreakMinutes * REST_CREDITS.perBreakMinute

export const EARNED_BREAK_MINUTES = Array.from(
  { length: REST_CREDITS.maxBreakMinutes - REST_CREDITS.minBreakMinutes + 1 },
  (_, index) => REST_CREDITS.minBreakMinutes + index
)

export type RestCredits = Readonly<{
  version: typeof REST_CREDITS.schemaVersion
  balance: number
  redemptions: number
  recentRedemptionIds: readonly string[]
}>

export const initialRestCredits: RestCredits = {
  version: REST_CREDITS.schemaVersion,
  balance: 0,
  redemptions: 0,
  recentRedemptionIds: [],
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0
}

export function isEarnedBreakMinutes(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= REST_CREDITS.minBreakMinutes &&
    value <= REST_CREDITS.maxBreakMinutes
  )
}

export function availableBreakMinutes(balance: number) {
  return Math.min(
    REST_CREDITS.maxBreakMinutes,
    Math.floor(balance / REST_CREDITS.perBreakMinute)
  )
}

export function restCreditCost(minutes: number) {
  return minutes * REST_CREDITS.perBreakMinute
}

export function restoreRestCredits(value: unknown): RestCredits {
  const saved = value as Partial<RestCredits> | null
  if (saved?.version !== REST_CREDITS.schemaVersion) return initialRestCredits
  const ids = Array.isArray(saved.recentRedemptionIds)
    ? [
        ...new Set(
          saved.recentRedemptionIds.filter((id) => typeof id === "string" && id)
        ),
      ].slice(-REST_CREDITS.redemptionHistoryLimit)
    : []
  return {
    version: REST_CREDITS.schemaVersion,
    balance: isCount(saved.balance) ? saved.balance : 0,
    redemptions: isCount(saved.redemptions)
      ? Math.max(saved.redemptions, ids.length)
      : ids.length,
    recentRedemptionIds: ids,
  }
}

export function awardRestCredits(credits: RestCredits, focusMinutes: number) {
  const focusAward = isCount(focusMinutes)
    ? focusMinutes * REST_CREDITS.perFocusMinute
    : 0
  const earned = Math.min(focusAward, Number.MAX_SAFE_INTEGER - credits.balance)
  const balance = credits.balance + earned
  return {
    credits: { ...credits, balance },
    earned,
    unlocked:
      credits.balance < REST_CREDIT_THRESHOLD &&
      balance >= REST_CREDIT_THRESHOLD,
  }
}

export function canRedeemBreak(
  credits: RestCredits,
  minutes: number,
  expectedRedemptions: number
) {
  return (
    credits.redemptions === expectedRedemptions &&
    credits.redemptions < Number.MAX_SAFE_INTEGER &&
    isEarnedBreakMinutes(minutes) &&
    minutes <= availableBreakMinutes(credits.balance)
  )
}

export function redeemBreakCredits(
  credits: RestCredits,
  minutes: number,
  expectedRedemptions: number,
  sessionId: string
): RestCredits | null {
  if (
    !canRedeemBreak(credits, minutes, expectedRedemptions) ||
    !sessionId ||
    credits.recentRedemptionIds.includes(sessionId)
  )
    return null

  return {
    ...credits,
    balance: credits.balance - restCreditCost(minutes),
    redemptions: credits.redemptions + 1,
    recentRedemptionIds: [...credits.recentRedemptionIds, sessionId].slice(
      -REST_CREDITS.redemptionHistoryLimit
    ),
  }
}
