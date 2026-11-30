import { createAnalytics } from "./analytics"
import { readBetaConfig } from "./beta-config"

export const betaConfig = readBetaConfig({
  VITE_POSTHOG_KEY: import.meta.env.VITE_POSTHOG_KEY,
  VITE_POSTHOG_HOST: import.meta.env.VITE_POSTHOG_HOST,
  VITE_FEEDBACK_URL: import.meta.env.VITE_FEEDBACK_URL,
  VITE_QUESTIONNAIRE_URL: import.meta.env.VITE_QUESTIONNAIRE_URL,
})
// Increment when the data covered by the consent disclosure changes materially.
const ANALYTICS_CONSENT_VERSION = 2
export const analyticsConsentScope = betaConfig.analytics
  ? JSON.stringify([
      ANALYTICS_CONSENT_VERSION,
      betaConfig.analytics.endpoint,
      betaConfig.analytics.key,
    ])
  : null

export const browserAnalytics = createAnalytics(betaConfig.analytics, {
  send: (url, options) => fetch(url, options),
  newId: () => crypto.randomUUID(),
})
