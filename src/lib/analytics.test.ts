import { describe, expect, it, vi } from "vitest"

import { createAnalytics } from "./analytics"
import { readBetaConfig } from "./beta-config"
import { missions, scenes } from "./novelty"
import {
  analyticsConsentFor,
  defaultSettings,
  restoreSettings,
} from "./settings"

const config = readBetaConfig({
  VITE_POSTHOG_KEY: "phc_beta_test",
  VITE_POSTHOG_HOST: "https://events.example.test",
}).analytics

function fixture(analytics = config) {
  const send = vi.fn<typeof fetch>().mockResolvedValue(new Response())
  const newId = vi
    .fn()
    .mockReturnValueOnce("page-one")
    .mockReturnValue("page-two")
  const client = createAnalytics(analytics, { send, newId })
  const events = () =>
    send.mock.calls.map(([, options]) => JSON.parse(String(options?.body)))
  return { client, send, newId, events }
}

describe("beta configuration", () => {
  it("defaults to a local-only app with no third-party destinations", () => {
    expect(readBetaConfig({})).toEqual({
      analytics: null,
      feedbackUrl: null,
      questionnaireUrl: null,
      publicUrl: null,
    })
    const { client, send, newId } = fixture(null)
    client.syncConsent("granted")
    client.capture("focus_session_started")
    expect(send).not.toHaveBeenCalled()
    expect(newId).not.toHaveBeenCalled()
  })

  it("accepts only a configured HTTPS questionnaire link and keeps analytics off", () => {
    const url = "https://research.example.test/focus-style"
    expect(readBetaConfig({ VITE_QUESTIONNAIRE_URL: url })).toMatchObject({
      questionnaireUrl: url,
      analytics: null,
    })
    for (const invalid of [
      "/focus-style",
      "http://research.example.test/form",
      "javascript:void(0)",
      "https://user:secret@research.example.test/form",
    ]) {
      expect(
        readBetaConfig({ VITE_QUESTIONNAIRE_URL: invalid }).questionnaireUrl
      ).toBeNull()
    }
  })

  it("requires an ingestion origin and public project token, and validates link destinations", () => {
    expect(config).toEqual({
      key: "phc_beta_test",
      endpoint: "https://events.example.test/i/v0/e/",
    })
    expect(
      readBetaConfig({ VITE_POSTHOG_KEY: "phc_test" }).analytics
    ).toBeNull()
    expect(
      readBetaConfig({
        VITE_POSTHOG_KEY: "phc_test",
        VITE_POSTHOG_HOST: "https://events.example.test/path",
      }).analytics
    ).toBeNull()
    expect(
      readBetaConfig({
        VITE_POSTHOG_KEY: "phx_personal",
        VITE_POSTHOG_HOST: "https://events.example.test",
      }).analytics
    ).toBeNull()
    for (const value of [
      "javascript:alert(1)",
      "http://example.test",
      "https://person:secret@example.test",
      "/relative",
      "   ",
    ]) {
      expect(
        readBetaConfig({ VITE_FEEDBACK_URL: value }).feedbackUrl
      ).toBeNull()
    }
    const feedbackUrl = "https://feedback.example.test/form?id=beta"
    expect(readBetaConfig({ VITE_FEEDBACK_URL: feedbackUrl }).feedbackUrl).toBe(
      feedbackUrl
    )
    expect(
      readBetaConfig({ VITE_PUBLIC_URL: "https://flodoro.example.test" })
        .publicUrl
    ).toBe("https://flodoro.example.test/")
  })
})

describe("analytics consent and transport", () => {
  it("requires a current destination and disclosure for saved grants", () => {
    const scope = JSON.stringify([1, config?.endpoint, config?.key])
    const grant = restoreSettings({
      analyticsConsent: "granted",
      analyticsConsentScope: scope,
    })
    expect(analyticsConsentFor(grant, scope)).toBe("granted")
    expect(analyticsConsentFor(grant, null)).toBe("unset")
    expect(
      analyticsConsentFor(
        grant,
        JSON.stringify([2, config?.endpoint, config?.key])
      )
    ).toBe("unset")
    expect(
      analyticsConsentFor(
        grant,
        JSON.stringify([1, "https://other.example.test/i/v0/e/", config?.key])
      )
    ).toBe("unset")
    expect(
      analyticsConsentFor(
        grant,
        JSON.stringify([1, config?.endpoint, "phc_other_project"])
      )
    ).toBe("unset")
    expect(
      analyticsConsentFor(
        restoreSettings({ analyticsConsent: "granted" }),
        scope
      )
    ).toBe("unset")
    const decline = restoreSettings({ ...grant, analyticsConsent: "declined" })
    expect(decline.analyticsConsentScope).toBeNull()
    expect(analyticsConsentFor(decline, null)).toBe("declined")
  })

  it("leaves missing and invalid consent off by default", () => {
    expect(defaultSettings.analyticsConsent).toBe("unset")
    expect(restoreSettings({}).analyticsConsent).toBe("unset")
    expect(restoreSettings({ analyticsConsent: true }).analyticsConsent).toBe(
      "unset"
    )
    const { client, send, newId } = fixture()
    client.capture("mission_revealed")
    client.syncConsent("unset")
    client.syncConsent("declined")
    client.capture("focus_session_completed")
    expect(send).not.toHaveBeenCalled()
    expect(newId).not.toHaveBeenCalled()
  })

  it("opens a single opted-in page and sends only allowlisted properties", () => {
    const { client, send, events, newId } = fixture()
    client.syncConsent("granted")
    client.syncConsent("granted")
    const payload = {
      selected_duration_minutes: 30,
      duration_range_min: 25,
      duration_range_max: 55,
      range_type: "default",
      pause_policy: "pausable",
      mission_id: missions[0].id,
      theme_id: scenes[0].id,
      task: "Private task",
      session_id: "local-session-123",
      email: "user@example.test",
    } as const
    client.capture("focus_session_started", payload)
    expect(events()).toEqual([
      {
        api_key: "phc_beta_test",
        distinct_id: "page-one",
        event: "app_opened",
        properties: { $process_person_profile: false, $geoip_disable: true },
      },
      {
        api_key: "phc_beta_test",
        distinct_id: "page-one",
        event: "focus_session_started",
        properties: {
          selected_duration_minutes: 30,
          duration_range_min: 25,
          duration_range_max: 55,
          range_type: "default",
          pause_policy: "pausable",
          mission_id: missions[0].id,
          theme_id: scenes[0].id,
          $process_person_profile: false,
          $geoip_disable: true,
        },
      },
    ])
    expect(newId).toHaveBeenCalledTimes(1)
    expect(send.mock.calls[0][1]).toMatchObject({
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
    })
  })

  it("drops unrecognized data restored in mission and theme fields", () => {
    const { client, events } = fixture()
    client.syncConsent("granted")
    client.capture("mission_revealed", {
      mission_id: "some free text",
      theme_id: "user@example.test",
    })
    expect(events()[1].properties).toEqual({
      $process_person_profile: false,
      $geoip_disable: true,
    })
  })

  it("aborts pending work and keeps sending off on a stale grant until withdrawal is saved", () => {
    const { client, send, events } = fixture()
    client.syncConsent("granted")
    const signal = send.mock.calls[0][1]?.signal
    client.withdraw()
    expect(signal?.aborted).toBe(true)
    client.syncConsent("granted")
    client.capture("mission_revealed")
    client.syncConsent("declined")
    client.capture("mission_rerolled")
    expect(events().map(({ event }) => event)).toEqual(["app_opened"])
    client.syncConsent("granted")
    client.capture("mission_revealed")
    expect(
      events().map(({ event, distinct_id }) => [event, distinct_id])
    ).toEqual([
      ["app_opened", "page-one"],
      ["mission_revealed", "page-two"],
    ])
  })

  it("handles a failed analytics connection without throwing or replaying queued events", async () => {
    const { client, send } = fixture()
    send.mockRejectedValue(new Error("Offline"))
    expect(() => client.syncConsent("granted")).not.toThrow()
    expect(() => client.capture("mission_revealed")).not.toThrow()
    await Promise.resolve()
    expect(send).toHaveBeenCalledTimes(2)
  })
})
