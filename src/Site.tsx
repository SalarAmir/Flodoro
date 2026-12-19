import {
  lazy,
  Suspense,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react"
import { LazyMotion, MotionConfig, domAnimation } from "motion/react"

import { useMotionPreference } from "@/components/flodoro/primitives"
import { navigate, RouteLink } from "@/components/flodoro/route-link"
import { PrivacyPage } from "@/components/flodoro/privacy-page"
import { useApplyTheme } from "@/components/theme-provider"
import { analyticsConsentScope, browserAnalytics } from "@/lib/browser-beta"
import { applyPageMetadata } from "@/lib/browser-seo"
import { isAccountRoute, routeFor } from "@/lib/routes"
import {
  accountAvailability,
  browserBackendConfig,
  hasStoredAccountSession,
} from "@/lib/backend/config"
import { seoPages } from "@/lib/seo"
import { analyticsConsentFor, type AnalyticsConsent } from "@/lib/settings"
import {
  createBrowserTimerStore,
  getInitialTimerSnapshot,
  TIMER_STORAGE_KEY,
} from "@/lib/timer-store"

const App = lazy(() => import("./App"))
const AccountWorkspace = lazy(
  () => import("@/components/auth/account-workspace")
)
const AuthPage = lazy(() => import("@/components/auth/auth-page"))
const PublicLanding = lazy(() => import("./components/flodoro/public-landing"))
const AccountRouteGate = lazy(
  () => import("@/components/auth/account-route-gate")
)
const BetaFooter = lazy(() =>
  import("./components/flodoro/beta-footer").then(({ BetaFooter }) => ({
    default: BetaFooter,
  }))
)

function subscribeToPath(change: () => void) {
  window.addEventListener("popstate", change)
  return () => window.removeEventListener("popstate", change)
}

function subscribeToAccountSession(change: () => void) {
  const unsubscribe = subscribeToPath(change)
  window.addEventListener("storage", change)
  return () => {
    unsubscribe()
    window.removeEventListener("storage", change)
  }
}

const subscribeAvailability = () => () => {}
const prerenderedAvailability = () => accountAvailability()

export function Site({
  initialPath = "/",
  Landing = PublicLanding,
  Pricing,
  Footer = BetaFooter,
  readAuthCode,
}: {
  initialPath?: string
  Landing?:
    | typeof import("./components/flodoro/public-landing").default
    | typeof PublicLanding
  Pricing?: typeof import("./components/flodoro/landing-details").LandingPricing
  Footer?:
    | typeof import("./components/flodoro/beta-footer").BetaFooter
    | typeof BetaFooter
  readAuthCode?: () => string | null
}) {
  const [timerStore] = useState(() =>
    typeof window === "undefined" ? null : createBrowserTimerStore()
  )
  const snapshot = useSyncExternalStore(
    timerStore?.subscribe ?? (() => () => {}),
    timerStore?.getSnapshot ?? getInitialTimerSnapshot,
    getInitialTimerSnapshot
  )
  const pathname = useSyncExternalStore(
    subscribeToPath,
    () => window.location.pathname,
    () => initialPath
  )
  const requested = routeFor(pathname)
  const checkingLandingSession = useSyncExternalStore(
    subscribeToAccountSession,
    () => requested === "landing" && hasStoredAccountSession(),
    () => false
  )
  const availability = useSyncExternalStore(
    subscribeAvailability,
    () => accountAvailability(window.location.origin),
    prerenderedAvailability
  )
  const inSession = "session" in snapshot.data.timer
  const returnToTimer =
    inSession &&
    requested !== "app" &&
    requested !== "privacy" &&
    requested !== "onboarding" &&
    !checkingLandingSession &&
    !isAccountRoute(requested)
  const route = returnToTimer ? "app" : requested
  const consent = analyticsConsentFor(snapshot.settings, analyticsConsentScope)
  const reduceMotion = useMotionPreference(snapshot.settings.motion)
  useApplyTheme(snapshot.settings.theme)

  useEffect(() => {
    if (returnToTimer) navigate("/app", true)
  }, [returnToTimer])

  useEffect(() => {
    if (route !== "landing" || !hasStoredAccountSession())
      document.getElementById("root")?.removeAttribute("data-restoring-account")
  }, [route, checkingLandingSession])

  useEffect(() => {
    applyPageMetadata(seoPages[route])
  }, [route])

  useEffect(() => {
    if (route === "app" || isAccountRoute(route)) return
    browserAnalytics.syncConsent(snapshot.persistence ? "unset" : consent)
    if (route === "landing" && !hasStoredAccountSession())
      browserAnalytics.captureOnce("landing_viewed")
  }, [route, consent, snapshot.persistence, checkingLandingSession])

  useEffect(() => {
    if (route === "app" || !timerStore) return
    function sync(event: StorageEvent) {
      if (event.key === TIMER_STORAGE_KEY || event.key === null)
        void timerStore?.refresh()
    }
    window.addEventListener("storage", sync)
    return () => window.removeEventListener("storage", sync)
  }, [route, timerStore])

  function setConsent(choice: AnalyticsConsent) {
    if (choice === "declined") browserAnalytics.withdraw()
    void timerStore?.dispatch({
      type: "settings",
      changes: {
        analyticsConsent: choice,
        analyticsConsentScope:
          choice === "granted" ? analyticsConsentScope : null,
      },
    })
  }

  const landing = (
    <>
      <Landing
        availability={availability}
        reduceMotion={reduceMotion}
        Pricing={Pricing}
      />
      <Suspense fallback={null}>
        <Footer
          publicPage
          consent={consent}
          canSaveChoice={!snapshot.persistence}
          setConsent={setConsent}
        />
      </Suspense>
    </>
  )

  return (
    <Suspense
      fallback={
        <main className="content-shell">
          <p role="status">Opening Flodoro…</p>
        </main>
      }
    >
      {route === "app" && timerStore ? (
        browserBackendConfig() ? (
          <AccountWorkspace guest={timerStore} />
        ) : (
          <App timerStore={timerStore} />
        )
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
              {route === "landing" &&
                (checkingLandingSession ? (
                  <AccountRouteGate mode="landing">{landing}</AccountRouteGate>
                ) : (
                  landing
                ))}
              {route === "onboarding" && (
                <AccountRouteGate
                  mode="onboarding"
                  reduceMotion={reduceMotion}
                />
              )}
              {route === "privacy" && <PrivacyPage />}
              {isAccountRoute(route) && (
                <AuthPage
                  key={route}
                  route={route}
                  readAuthCode={readAuthCode}
                />
              )}
              {route === "missing" && (
                <main id="main-content" className="content-shell">
                  <h1>Page not found</h1>
                  <RouteLink primary href="/app">
                    Open App
                  </RouteLink>
                </main>
              )}
            </div>
          </LazyMotion>
        </MotionConfig>
      )}
    </Suspense>
  )
}
