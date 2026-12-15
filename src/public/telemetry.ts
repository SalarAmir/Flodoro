import { useEffect } from "react"
import {
  allowedValue,
  pageSlugs,
  referrerChannel,
  toolIds,
  type ToolAction,
} from "@/lib/acquisition"
import { workProperties, type AnalyticsProperties } from "@/lib/analytics"
import { analyticsConsentScope, browserAnalytics } from "@/lib/browser-beta"
import { analyticsConsentFor } from "@/lib/settings"
import { createBrowserTimerStore, TIMER_STORAGE_KEY } from "@/lib/timer-store"
import type { TimerData } from "@/lib/timer"
import { publicContent, type PublicKey } from "./catalog"

function properties(route: PublicKey): AnalyticsProperties {
  return {
    page_slug: pageSlugs[route],
    tool_id: allowedValue(toolIds, route),
    acquisition_channel: referrerChannel(
      document.referrer,
      window.location.origin
    ),
  }
}

export function usePublicAnalytics(route: PublicKey) {
  useEffect(() => {
    if (!analyticsConsentScope) return
    function sync(event?: StorageEvent | Event) {
      if (
        event?.type === "storage" &&
        "key" in event &&
        event.key !== TIMER_STORAGE_KEY &&
        event.key !== null
      )
        return
      // Read the same consent snapshot as the app without reconciling its timer.
      const { settings, persistence } = createBrowserTimerStore().getSnapshot()
      browserAnalytics.syncConsent(
        persistence
          ? "unset"
          : analyticsConsentFor(settings, analyticsConsentScope)
      )
      const context = properties(route)
      if (publicContent[route].article)
        browserAnalytics.captureOnce("article_viewed", context)
      else if (publicContent[route].section === "product")
        browserAnalytics.captureOnce("seo_landing_viewed", context)
      if (context.tool_id)
        browserAnalytics.captureOnce("free_tool_opened", context)
    }

    sync()
    window.addEventListener("storage", sync)
    window.addEventListener("pageshow", sync)
    window.addEventListener("focus", sync)
    return () => {
      window.removeEventListener("storage", sync)
      window.removeEventListener("pageshow", sync)
      window.removeEventListener("focus", sync)
    }
  }, [route])
}

type Capture = Parameters<typeof browserAnalytics.capture>
export function capturePublic(
  route: PublicKey,
  event: Capture[0],
  detail?: AnalyticsProperties
) {
  if (analyticsConsentScope)
    browserAnalytics.capture(event, { ...properties(route), ...detail })
}

export function toolInteraction(route: PublicKey, action: ToolAction) {
  capturePublic(route, "free_tool_interaction", { interaction: action })
}

export function capturePreviewTransition(
  route: PublicKey,
  action: string,
  before: TimerData,
  after: TimerData,
  fixed: boolean
) {
  if (before.timer === after.timer) return
  const next = after.timer
  if (action === "prepare" && next.status === "ready") {
    toolInteraction(route, "reveal")
    if (!fixed)
      capturePublic(
        route,
        "random_duration_revealed",
        workProperties(after, next.minutes, next.discovery)
      )
  }
  if (action === "start-work" && next.status === "running") {
    toolInteraction(route, "start")
    capturePublic(
      route,
      "standalone_timer_started",
      workProperties(after, next.session.minutes)
    )
  }
  if (
    next.status === "completed" &&
    before.timer.status === "running" &&
    next.outcome === "elapsed"
  ) {
    capturePublic(route, "standalone_timer_completed", {
      ...workProperties(after, next.session.minutes),
      session_outcome: "completed",
    })
  }
  if (
    action === "pause" ||
    action === "resume" ||
    action === "reset" ||
    action === "end"
  ) {
    toolInteraction(route, action)
  }
}
