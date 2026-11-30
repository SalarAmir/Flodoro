export const SPECIAL_REST = {
  pointsPerMinute: 1,
  pointsPerToken: 100,
  minutes: 20,
  sceneId: "rest-retreat",
} as const

export type RestBalance = Readonly<{
  points: number
  tokens: number
  redemptions: number
}>

export type RestAward = Readonly<{
  before: number
  earned: number
  points: number
  tokens: number
}>

export const initialRestBalance: RestBalance = {
  points: 0,
  tokens: 0,
  redemptions: 0,
}

function count(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0
}

export function restoreRestBalance(value: unknown): RestBalance {
  const saved = value as Partial<RestBalance> | null
  return {
    points:
      count(saved?.points) && saved.points < SPECIAL_REST.pointsPerToken
        ? saved.points
        : 0,
    tokens: count(saved?.tokens) ? saved.tokens : 0,
    redemptions: count(saved?.redemptions) ? saved.redemptions : 0,
  }
}

export function restAward(before: number, minutes: number): RestAward {
  const earned = minutes * SPECIAL_REST.pointsPerMinute
  const total = before + earned
  return {
    before,
    earned,
    points: total % SPECIAL_REST.pointsPerToken,
    tokens: Math.floor(total / SPECIAL_REST.pointsPerToken),
  }
}

export function addRestAward(
  balance: RestBalance,
  award: RestAward
): RestBalance {
  return {
    ...balance,
    points: award.points,
    tokens: Math.min(Number.MAX_SAFE_INTEGER, balance.tokens + award.tokens),
  }
}

export function redeemRest(balance: RestBalance, expectedRedemptions: number) {
  if (
    !balance.tokens ||
    balance.redemptions !== expectedRedemptions ||
    balance.redemptions === Number.MAX_SAFE_INTEGER
  )
    return null
  return {
    ...balance,
    tokens: balance.tokens - 1,
    redemptions: balance.redemptions + 1,
  }
}
