import { StrictMode } from "react"
import { renderToString } from "react-dom/server"

import { Site } from "../Site"
import { AppErrorBoundary } from "../components/flodoro/app-error-boundary"
import { PrivacyPage } from "../components/flodoro/privacy-page"
import { seoPages as siteSeoPages } from "../lib/seo"
import { publicKeyFor } from "../public/catalog"
import { contentSeoPages } from "../public/metadata"

export { CANONICAL_ORIGIN, canonicalUrl, pageMetadata } from "../lib/seo"

export const seoPages = { ...siteSeoPages, ...contentSeoPages }

type Route = keyof typeof seoPages

function publicMarkup(markup: string) {
  if (markup.includes("<!--$!-->") || /<script\b/i.test(markup)) {
    throw new Error(
      "A public route could not render a complete script-free document at build time."
    )
  }
  return { markup, hydrate: true }
}

export async function renderPage(route: Route) {
  if (route === "privacy")
    return { markup: renderToString(<PrivacyPage />), hydrate: false }
  const page = seoPages[route]
  const contentRoute = publicKeyFor(page.path)
  if (contentRoute) {
    const { PublicPage } = await import("../public/PublicPage")
    return publicMarkup(
      renderToString(
        <StrictMode>
          <AppErrorBoundary>
            <PublicPage route={contentRoute} />
          </AppErrorBoundary>
        </StrictMode>
      )
    )
  }
  if (page.indexable) {
    const [{ default: PublicLanding }, { LandingPricing }, { BetaFooter }] =
      await Promise.all([
        import("../components/flodoro/public-landing"),
        import("../components/flodoro/landing-details"),
        import("../components/flodoro/beta-footer"),
      ])
    const markup = renderToString(
      <StrictMode>
        <AppErrorBoundary>
          <Site
            initialPath={page.path}
            Landing={PublicLanding}
            Pricing={LandingPricing}
            Footer={BetaFooter}
          />
        </AppErrorBoundary>
      </StrictMode>
    )
    return publicMarkup(markup)
  }

  const heading = page.title.replace(" — Flodoro", "")
  const markup = renderToString(
    <main id="main-content" className="content-shell">
      <h1>{heading}</h1>
      <p>{page.description}</p>
      {route !== "app" && <a href="/app">Open the focus timer</a>}{" "}
      <a href="/">Flodoro home</a>
    </main>
  )
  return { markup, hydrate: false }
}
