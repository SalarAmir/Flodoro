import { describe, expect, it } from "vitest"
import { seoPages } from "@/lib/seo"
import { publicContent, publicKeyFor, publicPaths } from "./catalog"
import { contentSeoPages } from "./metadata"

describe("acquisition catalog", () => {
  it("has unique indexable destinations with working internal targets", () => {
    const all = Object.values({ ...seoPages, ...contentSeoPages })
    expect(new Set(all.map((page) => page.path)).size).toBe(all.length)
    expect(new Set(all.map((page) => page.title)).size).toBe(all.length)
    expect(new Set(all.map((page) => page.description)).size).toBe(all.length)
    for (const [key, page] of Object.entries(contentSeoPages)) {
      expect(publicKeyFor(page.path + "/")).toBe(key)
      expect(page.indexable && page.sitemap).toBe(true)
    }
    for (const entry of Object.values(publicContent)) {
      for (const related of entry.related)
        expect(publicPaths[related]).toBeTruthy()
    }
    expect(publicKeyFor("/chrome-extension")).toBeUndefined()
    expect(publicKeyFor("/tools/25-minute-timer")).toBeUndefined()
  })
})
