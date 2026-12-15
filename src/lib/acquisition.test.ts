import { describe, expect, it, vi } from "vitest"
import { createAnalytics, type AnalyticsProperties } from "./analytics"
import { pageSlug, pageSlugs, referrerChannel } from "./acquisition"

describe("public acquisition analytics", () => {
  it("uses only coarse referral channels and neutral route identifiers", () => {
    const origin = "https://flodoro.app"
    expect(referrerChannel("", origin)).toBe("direct_or_unknown")
    expect(
      referrerChannel("https://www.google.ro/search?q=private", origin)
    ).toBe("search_referral")
    expect(referrerChannel(origin + "/private-visit", origin)).toBe("internal")
    expect(referrerChannel("https://www.google.com.example.org", origin)).toBe(
      "other_referral"
    )
    expect(pageSlugs.flexible).toBe("flexible-focus")
    expect(pageSlug("/adhd-focus-timer")).toBeUndefined()
  })

  it("blocks collection until consent, deduplicates views, and drops extra data", () => {
    const send = vi.fn<typeof fetch>().mockResolvedValue(new Response())
    const client = createAnalytics(
      { key: "phc_fixture", endpoint: "https://events.example.test/i/v0/e/" },
      { send, newId: () => "document-fixture" }
    )
    client.captureOnce("seo_landing_viewed")
    expect(send).not.toHaveBeenCalled()
    client.syncConsent("granted")
    const input = {
      page_slug: "flexible-focus",
      tool_id: "flexible",
      acquisition_channel: "search_referral",
      referrer: "https://example.test/secret?utm_campaign=secret",
      source_page_slug: "patient details",
      task: "private task text",
    } as unknown as AnalyticsProperties
    client.captureOnce("seo_landing_viewed", input)
    client.captureOnce("seo_landing_viewed", input)
    expect(send).toHaveBeenCalledTimes(2)
    const payload = JSON.parse(String(send.mock.calls[1][1]?.body))
    expect(payload.properties).toEqual({
      page_slug: "flexible-focus",
      tool_id: "flexible",
      acquisition_channel: "search_referral",
      $process_person_profile: false,
      $geoip_disable: true,
    })
    client.withdraw()
    client.capture("standalone_timer_started", input)
    expect(send).toHaveBeenCalledTimes(2)
  })
})
