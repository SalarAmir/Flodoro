import {
  lazy,
  Suspense,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react"
import { LazyMotion, MotionConfig, domAnimation } from "motion/react"

import { BetaFooter } from "@/components/flodoro/beta-footer"
import { useMotionPreference } from "@/components/flodoro/primitives"
import { navigate, RouteLink } from "@/components/flodoro/route-link"
import { useApplyTheme } from "@/components/theme-provider"
import { analyticsConsentScope, browserAnalytics } from "@/lib/browser-beta"
import { readOnboardingStatus } from "@/lib/focus-style"
import { routeFor } from "@/lib/routes"
import { analyticsConsentFor, type AnalyticsConsent } from "@/lib/settings"
import { createBrowserTimerStore, TIMER_STORAGE_KEY } from "@/lib/timer-store"

const App = lazy(() => import("./App"))
const PublicLanding = lazy(() => import("./components/flodoro/public-landing"))
const FocusOnboarding = lazy(
  () => import("./components/flodoro/focus-onboarding")
)

function subscribeToPath(change: () => void) {
  window.addEventListener("popstate", change)
  return () => window.removeEventListener("popstate", change)
}

export function Site() {
  const [timerStore] = useState(createBrowserTimerStore)
  const snapshot = useSyncExternalStore(
    timerStore.subscribe,
    timerStore.getSnapshot
  )
  const pathname = useSyncExternalStore(
    subscribeToPath,
    () => window.location.pathname
  )
  const requested = routeFor(pathname)
  const inSession = "session" in snapshot.data.timer
  const route = inSession && requested !== "app" ? "app" : requested
  const consent = analyticsConsentFor(snapshot.settings, analyticsConsentScope)
  const reduceMotion = useMotionPreference(snapshot.settings.motion)
  useApplyTheme(snapshot.settings.theme)

  useEffect(() => {
    if (inSession && requested !== "app") navigate("/app", true)
  }, [inSession, requested])

  useEffect(() => {
    document.title =
      route === "onboarding"
        ? "Discover your focus style — Flodoro"
        : route === "app"
          ? "Focus timer — Flodoro"
          : "Flodoro — A little room to focus"
  }, [route])

  useEffect(() => {
    if (route === "app") return
    browserAnalytics.syncConsent(snapshot.persistence ? "unset" : consent)
    if (route === "landing") browserAnalytics.captureOnce("landing_viewed")
    if (route === "onboarding")
      browserAnalytics.captureOnce("onboarding_started")
  }, [route, consent, snapshot.persistence])

  useEffect(() => {
    if (route === "app") return
    function sync(event: StorageEvent) {
      if (event.key === TIMER_STORAGE_KEY || event.key === null)
        void timerStore.refresh()
    }
    window.addEventListener("storage", sync)
    return () => window.removeEventListener("storage", sync)
  }, [route, timerStore])

  function setConsent(choice: AnalyticsConsent) {
    if (choice === "declined") browserAnalytics.withdraw()
    void timerStore.dispatch({
      type: "settings",
      changes: {
        analyticsConsent: choice,
        analyticsConsentScope:
          choice === "granted" ? analyticsConsentScope : null,
      },
    })
  }

  const returning =
    snapshot.visited ||
    !!readOnboardingStatus({
      getItem: (key) => window.localStorage.getItem(key),
    })

  return (
    <Suspense
      fallback={
        <main className="content-shell">
          <p role="status">Opening Flodoro…</p>
        </main>
      }
    >
      {route === "app" ? (
        <App timerStore={timerStore} />
      ) : (
        <MotionConfig reducedMotion={reduceMotion ? "always" : "never"}>
          <LazyMotion features={domAnimation} strict>
            <div
              className="app-frame experience"
              data-reduce-motion={reduceMotion}
              data-motion={snapshot.settings.motion}
            >
              <a className="skip-link" href="#main-content">
                Skip to content
              </a>
              {route === "landing" && (
                <PublicLanding
                  returning={returning}
                  reduceMotion={reduceMotion}
                />
              )}
              {route === "onboarding" && (
                <FocusOnboarding reduceMotion={reduceMotion} />
              )}
              {route === "missing" && (
                <main id="main-content" className="content-shell">
                  <h1>Page not found</h1>
                  <RouteLink primary href="/app">
                    Open App
                  </RouteLink>
                </main>
              )}
              {route === "landing" && (
                <BetaFooter
                  publicPage
                  consent={consent}
                  canSaveChoice={!snapshot.persistence}
                  setConsent={setConsent}
                />
              )}
            </div>
          </LazyMotion>
        </MotionConfig>
      )}
    </Suspense>
  )
}
