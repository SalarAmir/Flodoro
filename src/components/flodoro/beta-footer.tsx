import { useRef } from "react"
import { ArrowUpRight } from "lucide-react"

import { betaConfig } from "@/lib/browser-beta"
import type { AnalyticsConsent } from "@/lib/settings"
import { Action } from "./primitives"

export function BetaFooter({
  consent,
  canSaveChoice,
  setConsent,
  publicPage = false,
}: {
  consent: AnalyticsConsent
  canSaveChoice: boolean
  setConsent: (consent: AnalyticsConsent) => void
  publicPage?: boolean
}) {
  const { analytics, feedbackUrl } = betaConfig
  const aboutLink = useRef<HTMLAnchorElement>(null)
  const showConsent = !!analytics && canSaveChoice && consent === "unset"

  function chooseAnalytics(choice: AnalyticsConsent) {
    const focusTarget =
      aboutLink.current ?? document.getElementById("main-content")
    focusTarget?.focus({ preventScroll: true })
    setConsent(choice)
  }

  if (!publicPage && !showConsent && !feedbackUrl) return null

  return (
    <footer className="beta-footer">
      {showConsent && (
        <section className="beta-consent" aria-labelledby="analytics-heading">
          <div>
            <h2 id="analytics-heading">Help improve Flodoro?</h2>
            <p>
              Optional analytics shares timer, onboarding, and public tool
              activity with PostHog. Your task text and answers stay here.
            </p>
          </div>
          <div className="beta-consent-actions">
            <Action onClick={() => chooseAnalytics("granted")}>
              Allow analytics
            </Action>
            <Action onClick={() => chooseAnalytics("declined")}>Decline</Action>
          </div>
        </section>
      )}
      <div className="beta-footer-links">
        {publicPage && (
          <>
            <a className="beta-link" href="/app">
              Product
            </a>
            <a className="beta-link" href="/tools">
              Free tools
            </a>
            <a className="beta-link" href="/blog">
              Guides
            </a>
          </>
        )}
        {publicPage && (
          <a ref={aboutLink} className="beta-link" href="/privacy">
            About and privacy
          </a>
        )}
        {feedbackUrl && (
          <a
            className="beta-link"
            href={feedbackUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Send feedback (opens in a new tab)"
          >
            Send feedback <ArrowUpRight aria-hidden="true" />
          </a>
        )}
        {publicPage && (
          <a
            className="beta-link beta-attribution"
            href="https://www.netlify.com/"
          >
            Powered by Netlify
          </a>
        )}
      </div>
    </footer>
  )
}
