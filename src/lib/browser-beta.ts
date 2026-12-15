import {
  captureTransition,
  createAnalytics,
  type AnalyticsTransition,
} from "./analytics"
import { readBetaConfig } from "./beta-config"
import { firstMissionRequested, routeFor } from "./routes"
import { pageSlug } from "./acquisition"

export const betaConfig = readBetaConfig({
  VITE_POSTHOG_KEY: import.meta.env.VITE_POSTHOG_KEY,
  VITE_POSTHOG_HOST: import.meta.env.VITE_POSTHOG_HOST,
  VITE_FEEDBACK_URL: import.meta.env.VITE_FEEDBACK_URL,
})
// Increment when the data covered by the consent disclosure changes materially.
const ANALYTICS_CONSENT_VERSION = 5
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

export function appSourceProperties() {
  return {
    source_page_slug: pageSlug(
      new URLSearchParams(window.location.search).get("from")
    ),
  }
}

export function captureBrowserTransition(change: AnalyticsTransition) {
  const { source_page_slug } = appSourceProperties()
  captureTransition(
    {
      capture: browserAnalytics.capture,
      onSessionStart: (properties) =>
        browserAnalytics.onSessionStart({ ...properties, source_page_slug }),
      onSessionComplete: (properties) =>
        browserAnalytics.onSessionComplete({ ...properties, source_page_slug }),
    },
    change
  )
  if (change.firstMainAppStart) {
    browserAnalytics.captureOnce("first_main_app_session_started", {
      source_page_slug,
    })
  }
  if (
    change.action === "start-work" &&
    change.before.timer.status === "ready" &&
    change.after.timer.status === "running" &&
    change.after.timer.session.kind === "work" &&
    routeFor(window.location.pathname) === "app" &&
    firstMissionRequested(window.location.search)
  ) {
    browserAnalytics.captureOnce("first_mission_started")
    const url = new URL(window.location.href)
    url.searchParams.delete("mission")
    window.history.replaceState(window.history.state, "", url)
  }
}
