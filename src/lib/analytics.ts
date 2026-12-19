import type { AnalyticsConfig } from "./beta-config"
import {
  allowedValue,
  channels,
  pageSlug,
  toolActions,
  toolIds,
  type AcquisitionChannel,
  type PageSlug,
  type ToolAction,
  type ToolId,
} from "./acquisition"
import { missionFor, type DiscoveryHistory } from "./novelty"
import { findScene } from "./environments"
import { keepsakeFor, type KeepsakeId } from "./rewards"
import type { AnalyticsConsent } from "./settings"
import { isPauseMode, workRange, type Session, type TimerData } from "./timer"

type EventName =
  | "app_opened"
  | "mission_revealed"
  | "mission_rerolled"
  | "focus_session_started"
  | "focus_session_paused"
  | "focus_session_resumed"
  | "focus_session_completed"
  | "focus_session_ended_early"
  | "break_started"
  | "reward_unlocked"
  | "upgrade_clicked"
  | "landing_viewed"
  | "landing_cta_clicked"
  | "onboarding_started"
  | "onboarding_skipped"
  | "onboarding_completed"
  | "focus_profile_viewed"
  | "first_mission_started"
  | "first_main_app_session_started"
  | "seo_landing_viewed"
  | "free_tool_opened"
  | "free_tool_interaction"
  | "random_duration_revealed"
  | "standalone_timer_started"
  | "standalone_timer_completed"
  | "study_schedule_generated"
  | "schedule_copied"
  | "article_viewed"
  | "full_flodoro_cta_clicked"

export type AnalyticsProperties = Readonly<{
  selected_duration_minutes?: number
  duration_range_min?: number
  duration_range_max?: number
  range_type?: "default" | "custom"
  pause_policy?: "pausable" | "unpausable"
  mission_id?: string
  theme_id?: string
  session_outcome?: "completed" | "ended_early"
  reward_id?: KeepsakeId
  special_rest_unlocked?: true
  destination?: "app" | "focus" | "onboarding" | "signup" | "login"
  page_slug?: PageSlug
  source_page_slug?: PageSlug
  tool_id?: ToolId
  interaction?: ToolAction
  acquisition_channel?: AcquisitionChannel
}>

type Properties = AnalyticsProperties

function safeMinutes(value: unknown) {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0
    ? value
    : undefined
}

function allowlistedProperties(properties: Properties) {
  const { range_type, pause_policy, mission_id, theme_id, session_outcome } =
    properties
  return {
    page_slug: pageSlug(properties.page_slug),
    source_page_slug: pageSlug(properties.source_page_slug),
    tool_id: allowedValue(toolIds, properties.tool_id),
    interaction: allowedValue(toolActions, properties.interaction),
    acquisition_channel: allowedValue(channels, properties.acquisition_channel),
    selected_duration_minutes: safeMinutes(
      properties.selected_duration_minutes
    ),
    duration_range_min: safeMinutes(properties.duration_range_min),
    duration_range_max: safeMinutes(properties.duration_range_max),
    range_type:
      range_type === "default" || range_type === "custom"
        ? range_type
        : undefined,
    pause_policy: isPauseMode(pause_policy) ? pause_policy : undefined,
    mission_id:
      missionFor(mission_id).id === mission_id ? mission_id : undefined,
    theme_id: findScene(theme_id)?.id,
    special_rest_unlocked:
      properties.special_rest_unlocked === true ? true : undefined,
    session_outcome:
      session_outcome === "completed" || session_outcome === "ended_early"
        ? session_outcome
        : undefined,
    reward_id: keepsakeFor(properties.reward_id)?.id,
    destination:
      properties.destination === "app" ||
      properties.destination === "focus" ||
      properties.destination === "onboarding" ||
      properties.destination === "signup" ||
      properties.destination === "login"
        ? properties.destination
        : undefined,
  }
}

export function createAnalytics(
  config: AnalyticsConfig | null,
  environment: { send: typeof fetch; newId: () => string }
) {
  let pageId: string | null = null
  let connection: AbortController | null = null
  let opened = false
  let withdrawing = false
  const captured = new Set<EventName>()

  function stop() {
    connection?.abort()
    connection = null
    pageId = null
  }

  function capture(event: EventName, properties: Properties = {}) {
    if (!config || !pageId || !connection) return
    try {
      void environment
        .send(config.endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "omit",
          redirect: "error",
          referrerPolicy: "no-referrer",
          keepalive: true,
          signal: connection.signal,
          body: JSON.stringify({
            api_key: config.key,
            distinct_id: pageId,
            event,
            properties: {
              ...allowlistedProperties(properties),
              $process_person_profile: false,
              $geoip_disable: true,
            },
          }),
        })
        .catch(() => {})
    } catch {
      // Analytics must never block use of the timer.
    }
  }

  function syncConsent(consent: AnalyticsConsent, properties?: Properties) {
    if (consent !== "granted") {
      withdrawing = false
      stop()
      return
    }
    if (!config || withdrawing || pageId) return
    try {
      pageId = environment.newId()
      connection = new AbortController()
      if (!opened) {
        opened = true
        capture("app_opened", properties)
      }
    } catch {
      stop()
    }
  }

  return {
    capture,
    captureOnce(event: EventName, properties?: Properties) {
      if (!connection || captured.has(event)) return
      captured.add(event)
      capture(event, properties)
    },
    onSessionStart(properties: Properties) {
      capture("focus_session_started", properties)
    },
    onSessionComplete(properties: Properties) {
      capture("focus_session_completed", properties)
    },
    onUpgradeClick() {
      capture("upgrade_clicked")
    },
    syncConsent,
    withdraw() {
      withdrawing = true
      stop()
    },
  }
}

export function workProperties(
  data: TimerData,
  minutes: number,
  selection?: DiscoveryHistory,
  pausePolicy = data.preferences.mode
): Properties {
  const { min, max } = workRange(data.preferences)
  return {
    selected_duration_minutes: minutes,
    duration_range_min: min,
    duration_range_max: max,
    range_type: data.preferences.customRange ? "custom" : "default",
    pause_policy: pausePolicy,
    mission_id: selection?.missionId,
    theme_id: selection?.sceneId,
  }
}

export type AnalyticsTransition = Readonly<{
  action: string
  before: TimerData
  after: TimerData
  elapsed: Session | null
  specialRestUnlocked: boolean
  rewardIds: readonly KeepsakeId[]
  firstMainAppStart?: boolean
}>

export function captureTransition(
  {
    capture,
    onSessionStart,
    onSessionComplete,
  }: Pick<
    ReturnType<typeof createAnalytics>,
    "capture" | "onSessionStart" | "onSessionComplete"
  >,
  {
    action,
    before,
    after,
    elapsed,
    rewardIds,
    specialRestUnlocked,
  }: AnalyticsTransition
) {
  const previous = before.timer
  const next = after.timer
  const focus = (session: Extract<Session, { kind: "work" }>) =>
    workProperties(before, session.minutes, session, session.mode)

  if (elapsed?.kind === "work") {
    const props: Properties = {
      ...focus(elapsed),
      session_outcome: "completed",
    }
    onSessionComplete(
      specialRestUnlocked ? { ...props, special_rest_unlocked: true } : props
    )
    for (const reward_id of rewardIds)
      capture("reward_unlocked", { ...props, reward_id })
  }
  if (previous === next) return

  if (
    action === "reroll" &&
    previous.status === "ready" &&
    next.status === "ready"
  ) {
    capture(
      "mission_rerolled",
      workProperties(after, next.minutes, next.discovery)
    )
  }
  if (!("session" in next)) return
  const { session } = next
  if (session.kind === "break") {
    if (
      (action === "start-break" || action === "start-rest") &&
      next.status === "running"
    ) {
      capture("break_started", {
        selected_duration_minutes: session.minutes,
        theme_id: session.sceneId,
      })
    }
    return
  }
  if (
    action === "start-work" &&
    previous.status === "ready" &&
    next.status === "running"
  ) {
    onSessionStart(focus(session))
  } else if (
    action === "pause" &&
    previous.status === "running" &&
    next.status === "paused"
  ) {
    capture("focus_session_paused", focus(session))
  } else if (
    action === "resume" &&
    previous.status === "paused" &&
    next.status === "running"
  ) {
    capture("focus_session_resumed", focus(session))
  } else if (
    action === "end" &&
    next.status === "completed" &&
    next.outcome === "ended"
  ) {
    capture("focus_session_ended_early", {
      ...focus(session),
      session_outcome: "ended_early",
    })
  }
}
