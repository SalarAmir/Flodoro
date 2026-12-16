import { CANONICAL_ORIGIN } from "../seo"

const localHosts = new Set(["127.0.0.1", "localhost"])
const localPorts = new Set(["5173", "4173"])
export const authCallbackPath = "/auth/callback"

export function readBackendConfig(
  env: {
    VITE_FLODORO_ACCOUNTS_ENABLED?: string
    VITE_SUPABASE_URL?: string
    VITE_SUPABASE_PUBLISHABLE_KEY?: string
    VITE_SUPABASE_SIGNUP_ENABLED?: string
  },
  appOrigin: string
) {
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
  if (!key || !/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key)) return null
  try {
    const app = new URL(appOrigin)
    const api = new URL(env.VITE_SUPABASE_URL?.trim() ?? "")
    const local =
      app.protocol === "http:" &&
      localHosts.has(app.hostname) &&
      localPorts.has(app.port)
    const localApi = localHosts.has(api.hostname)
    if (!(local && localApi) && env.VITE_FLODORO_ACCOUNTS_ENABLED !== "true")
      return null
    if (app.origin !== appOrigin || (!local && app.origin !== CANONICAL_ORIGIN))
      return null
    if (
      api.pathname !== "/" ||
      api.search ||
      api.hash ||
      api.username ||
      api.password
    )
      return null
    if (
      localApi
        ? !local || !["http:", "https:"].includes(api.protocol)
        : api.protocol !== "https:"
    )
      return null

    return {
      url: api.origin,
      key,
      redirectTo: app.origin + authCallbackPath,
      signupEnabled:
        (local && localApi) || env.VITE_SUPABASE_SIGNUP_ENABLED === "true",
    }
  } catch {
    return null
  }
}

export function browserBackendConfig() {
  if (typeof window === "undefined") return null
  return readBackendConfig(
    {
      VITE_FLODORO_ACCOUNTS_ENABLED: import.meta.env
        .VITE_FLODORO_ACCOUNTS_ENABLED,
      VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
      VITE_SUPABASE_PUBLISHABLE_KEY: import.meta.env
        .VITE_SUPABASE_PUBLISHABLE_KEY,
      VITE_SUPABASE_SIGNUP_ENABLED: import.meta.env
        .VITE_SUPABASE_SIGNUP_ENABLED,
    },
    window.location.origin
  )
}
