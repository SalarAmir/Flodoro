import { describe, expect, it } from "vitest"
import { routeFor } from "./routes"
import { CANONICAL_ORIGIN, canonicalUrl, pageMetadata, seoPages } from "./seo"

describe("public SEO routes", () => {
  it("assigns each route a unique document and root-based canonical URL", () => {
    const entries = Object.entries(seoPages)
    expect(new Set(entries.map(([, page]) => page.title)).size).toBe(
      entries.length
    )
    expect(new Set(entries.map(([, page]) => page.description)).size).toBe(
      entries.length
    )
    for (const [route, page] of entries) {
      expect(routeFor(page.path)).toBe(route)
      expect(canonicalUrl(page.path)).toBe(CANONICAL_ORIGIN + page.path)
    }
  })

  it("lists only indexable public pages in the sitemap", () => {
    for (const page of Object.values(seoPages)) {
      if (page.sitemap) expect(page.indexable).toBe(true)
    }
    expect(
      Object.values(seoPages)
        .filter((page) => page.sitemap)
        .map((page) => page.path)
    ).toEqual(["/"])
    expect(routeFor("/unknown-example")).toBe("missing")
    expect(pageMetadata(seoPages.app).named.robots).toBe("noindex, follow")
    expect(pageMetadata(seoPages.onboarding).canonical).toBe(
      "https://flodoro.app/onboarding"
    )
    expect(pageMetadata(seoPages.missing).canonical).toBeNull()
    expect(pageMetadata(seoPages.landing).openGraph["og:image"]).toBe(
      "https://flodoro.app/flodoro/greenhouse.jpg"
    )
  })

  it("connects the website and web app to the actual publisher", () => {
    const graph = seoPages.landing.structuredData
    const org = graph.find((node) => node["@type"] === "Organization")
    const site = graph.find((node) => node["@type"] === "WebSite")
    const app = graph.find((node) => node["@type"] === "WebApplication")
    expect(org?.url).toBe(canonicalUrl("/"))
    expect(site?.publisher).toEqual({ "@id": org?.["@id"] })
    expect(app?.publisher).toEqual({ "@id": org?.["@id"] })
    expect(app).toMatchObject({ isAccessibleForFree: true })
    expect(app).not.toHaveProperty("aggregateRating")
  })
})
