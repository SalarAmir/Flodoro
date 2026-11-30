import {
  decodeDiscoveryPreferences,
  defaultDiscoveryPreferences,
  restoreDiscoveryPreferences,
  type DiscoveryPreferences,
} from "./novelty"
import { isBreakMinutes, type BreakMinutes } from "./timer"
import {
  defaultAmbient,
  restoreAmbient,
  type AmbientPreferences,
} from "./ambient"

export const THEMES = ["system", "light", "dark"] as const
export const MOTION_PREFERENCES = ["system", "reduce", "full"] as const
export type Theme = (typeof THEMES)[number]
export type MotionPreference = (typeof MOTION_PREFERENCES)[number]
export type AnalyticsConsent = "unset" | "granted" | "declined"
export type Settings = DiscoveryPreferences &
  Readonly<{
    theme: Theme
    motion: MotionPreference
    breakMinutes: BreakMinutes
    sound: boolean
    ambient: AmbientPreferences
    volume: number
    notifications: boolean
    analyticsConsent: AnalyticsConsent
    analyticsConsentScope: string | null
  }>

export const defaultSettings: Settings = {
  ...defaultDiscoveryPreferences,
  theme: "system",
  motion: "system",
  breakMinutes: 5,
  sound: false,
  ambient: defaultAmbient,
  volume: 50,
  notifications: false,
  analyticsConsent: "unset",
  analyticsConsentScope: null,
}

export function analyticsConsentFor(
  settings: Settings,
  scope: string | null
): AnalyticsConsent {
  if (settings.analyticsConsent !== "granted") return settings.analyticsConsent
  return scope && settings.analyticsConsentScope === scope ? "granted" : "unset"
}

export function restoreSettings(value: unknown): Settings {
  if (!value || typeof value !== "object") return defaultSettings
  const raw = value as Partial<Record<keyof Settings, unknown>>
  return {
    ...restoreDiscoveryPreferences(raw),
    theme: THEMES.find((theme) => theme === raw.theme) ?? defaultSettings.theme,
    motion:
      MOTION_PREFERENCES.find((motion) => motion === raw.motion) ??
      defaultSettings.motion,
    breakMinutes: isBreakMinutes(raw.breakMinutes)
      ? raw.breakMinutes
      : defaultSettings.breakMinutes,
    sound: raw.sound === true,
    ambient: restoreAmbient(raw.ambient),
    volume:
      typeof raw.volume === "number" && Number.isFinite(raw.volume)
        ? Math.min(100, Math.max(0, Math.round(raw.volume)))
        : defaultSettings.volume,
    notifications: raw.notifications === true,
    analyticsConsent:
      raw.analyticsConsent === "granted" || raw.analyticsConsent === "declined"
        ? raw.analyticsConsent
        : "unset",
    analyticsConsentScope:
      raw.analyticsConsent === "granted" &&
      typeof raw.analyticsConsentScope === "string"
        ? raw.analyticsConsentScope
        : null,
  }
}

export function migrateSettings(
  theme: string | null,
  motion: string | null,
  discovery: string | null
) {
  return restoreSettings({
    ...decodeDiscoveryPreferences(discovery),
    theme,
    motion: motion === "true" ? "reduce" : "system",
  })
}
