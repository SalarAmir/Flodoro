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
}: {
  consent: AnalyticsConsent
  canSaveChoice: boolean
  setConsent: (consent: AnalyticsConsent) => void
}) {
  const { analytics, feedbackUrl, questionnaireUrl } = betaConfig
  const aboutButton = useRef<HTMLButtonElement>(null)

  function chooseAnalytics(choice: AnalyticsConsent) {
    aboutButton.current?.focus({ preventScroll: true })
    setConsent(choice)
  }

  return (
    <footer className="beta-footer">
      {analytics && canSaveChoice && consent === "unset" && (
        <section className="beta-consent" aria-labelledby="analytics-heading">
          <div>
            <h2 id="analytics-heading">Help improve Flodoro?</h2>
            <p>
              Optional analytics shares basic timer and mission activity with
              PostHog. Your task text stays in this browser.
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
                Every whole minute from 25 to 55 is eligible by default. You can
                set your own range and choose whether to allow pauses.
              </p>
            </section>
            <section>
              <h3>What stays in this browser</h3>
              <p>
                Flodoro saves settings, revealed durations and missions, active
                sessions including their task text, recent history, XP,
                keepsakes, Rest Progress, and tokens in this browser. Use
                Preferences → Local data to clear Flodoro’s saved data.
              </p>
            </section>
            <section>
              <h3>Optional analytics</h3>
              {analytics ? (
                <p>
                  With your permission, Flodoro sends page opens, timer actions,
                  mission and environment choices, cosmetic unlocks, and Special
                  Rest unlocks to PostHog. Events include a random ID for this
                  page load and the duration and pause settings where relevant.
                  Task text stays local. PostHog receives connection details,
                  including your IP address, when it receives a request. Change
                  your choice in Preferences → Privacy at any time.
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
            {questionnaireUrl && (
              <section>
                <h3>Focus Style research</h3>
                <p>
                  The optional questionnaire opens an external form. The form
                  provider handles the answers you submit. Flodoro sends no app
                  identifiers and uses no answers to change the timer.
                </p>
              </section>
            )}
          </DialogContent>
        </Dialog>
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
      </div>
    </footer>
  )
}
