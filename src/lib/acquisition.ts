import type { PublicKey } from "../public/catalog"

export const pageSlugs = {
  random: "random-pomodoro-timer",
  flexible: "flexible-focus",
  rewards: "gamified-pomodoro-timer",
  study: "study-timer",
  tools: "tools",
  calculator: "pomodoro-calculator",
  schedule: "study-schedule-generator",
  challenge: "focus-challenge-generator",
  blog: "blog",
  variableGuide: "randomized-pomodoro-guide",
  flexibleGuide: "variable-routine-guide",
  rewardsGuide: "gamify-productivity-guide",
  studyGuide: "study-schedule-guide",
} as const satisfies Record<PublicKey, string>

const publicSlugs = Object.values(pageSlugs)
export type PageSlug = (typeof publicSlugs)[number]

export const toolIds = [
  "random",
  "flexible",
  "rewards",
  "study",
  "calculator",
  "schedule",
  "challenge",
] as const
export type ToolId = (typeof toolIds)[number]

export const toolActions = [
  "reveal",
  "start",
  "pause",
  "resume",
  "reset",
  "end",
  "calculate",
  "generate_schedule",
  "copy_schedule",
  "print_schedule",
] as const
export type ToolAction = (typeof toolActions)[number]

export const channels = [
  "search_referral",
  "internal",
  "other_referral",
  "direct_or_unknown",
] as const
export type AcquisitionChannel = (typeof channels)[number]

export function allowedValue<T extends string>(
  values: readonly T[],
  value: unknown
): T | undefined {
  return values.find((item) => item === value)
}

export function pageSlug(value: unknown) {
  return allowedValue(publicSlugs, value)
}

const searchHosts = new Set([
  "google.com",
  "google.co.uk",
  "google.ca",
  "google.de",
  "google.fr",
  "google.ro",
  "bing.com",
  "search.yahoo.com",
  "duckduckgo.com",
  "search.brave.com",
])

export function referrerChannel(
  referrer: string,
  origin: string
): AcquisitionChannel {
  if (!referrer) return "direct_or_unknown"
  try {
    const url = new URL(referrer)
    if (url.origin === origin) return "internal"
    return searchHosts.has(url.hostname.replace(/^www\./, ""))
      ? "search_referral"
      : "other_referral"
  } catch {
    return "direct_or_unknown"
  }
}
