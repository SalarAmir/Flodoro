export type AnalyticsConfig = Readonly<{ key: string; endpoint: string }>

type BetaEnvironment = Readonly<{
  VITE_POSTHOG_KEY?: string
  VITE_POSTHOG_HOST?: string
  VITE_FEEDBACK_URL?: string
  VITE_QUESTIONNAIRE_URL?: string
  VITE_PUBLIC_URL?: string
}>

function httpsUrl(value?: string) {
  if (!value?.trim()) return null
  try {
    const url = new URL(value.trim())
    return url.protocol === "https:" && !url.username && !url.password
      ? url
      : null
  } catch {
    return null
  }
}

function siteRoot(value?: string) {
  const url = httpsUrl(value)
  return url && url.pathname === "/" && !url.search && !url.hash ? url : null
}

export function readBetaConfig(env: BetaEnvironment) {
  const key = env.VITE_POSTHOG_KEY?.trim()
  const host = siteRoot(env.VITE_POSTHOG_HOST)
  const analytics: AnalyticsConfig | null =
    key && /^phc_[A-Za-z0-9_-]+$/.test(key) && host
      ? { key, endpoint: new URL("/i/v0/e/", host).href }
      : null

  return {
    analytics,
    feedbackUrl: httpsUrl(env.VITE_FEEDBACK_URL)?.href ?? null,
    questionnaireUrl: httpsUrl(env.VITE_QUESTIONNAIRE_URL)?.href ?? null,
    publicUrl: siteRoot(env.VITE_PUBLIC_URL)?.href ?? null,
  }
}
