import { useRef } from "react"
import { ArrowUpRight } from "lucide-react"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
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
  const aboutButton = useRef<HTMLButtonElement>(null)
  const showConsent = !!analytics && canSaveChoice && consent === "unset"

  function chooseAnalytics(choice: AnalyticsConsent) {
    const focusTarget =
      aboutButton.current ?? document.getElementById("main-content")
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
          <Dialog>
            <DialogTrigger ref={aboutButton} className="beta-link">
              About and privacy
            </DialogTrigger>
            <DialogContent className="fd-dialog beta-about">
              <DialogHeader>
                <DialogTitle>About Flodoro</DialogTitle>
                <DialogDescription>
                  A little room to focus, one mission at a time.
                </DialogDescription>
              </DialogHeader>
              <section>
                <h3>How it works</h3>
                <p>
                  Reveal a mission and a random focus duration before you start.
                  Every whole minute from 25 to 55 is eligible by default. You
                  can set your own range and choose whether to allow pauses.
                </p>
              </section>
              <section>
                <h3>What stays in this browser</h3>
                <p>
                  Flodoro saves settings, revealed durations and missions,
                  active sessions including their task text, recent history, XP,
                  keepsakes, Rest Progress, and tokens in this browser. Use
                  Preferences → Local data to clear Flodoro’s saved data.
                </p>
              </section>
              <section>
                <h3>Optional analytics</h3>
                {analytics ? (
                  <p>
                    With your permission, Flodoro sends page opens, timer
                    actions, mission and environment choices, cosmetic unlocks,
                    Special Rest unlocks, onboarding milestones, public tool
                    actions, and preview clicks to PostHog. Events can include a
                    coarse referral category, a random ID for this page load,
                    and timer settings. Task text stays local. PostHog receives
                    connection details, including your IP address, when it
                    receives a request. Change your choice in Preferences →
                    Privacy at any time.
                  </p>
                ) : (
                  <p>Analytics is off for this version of Flodoro.</p>
                )}
              </section>
              {feedbackUrl && (
                <section>
                  <h3>Feedback</h3>
                  <p>
                    Send feedback opens an external form for bugs, confusing
                    interactions, suggestions, or general impressions. The form
                    provider receives what you submit. Flodoro sends no task or
                    progress data with the link.
                  </p>
                </section>
              )}
              <section>
                <h3>Focus Style questionnaire</h3>
                <p>
                  The optional questionnaire builds a playful profile on the
                  current page. Answers stay in memory and disappear when you
                  leave. The browser remembers whether you finished or skipped.
                </p>
              </section>
            </DialogContent>
          </Dialog>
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
