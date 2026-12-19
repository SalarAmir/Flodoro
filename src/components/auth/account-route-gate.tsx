import { lazy, useEffect, type ReactNode } from "react"

import { navigate } from "@/components/flodoro/route-link"
import { useAuth } from "@/hooks/use-auth"
import {
  browserOnboardingStorage,
  readFocusOnboarding,
} from "@/lib/backend/onboarding"

const FocusOnboarding = lazy(
  () => import("@/components/flodoro/focus-onboarding")
)

export default function AccountRouteGate({
  mode,
  children,
  reduceMotion = false,
}: {
  mode: "landing" | "onboarding"
  children?: ReactNode
  reduceMotion?: boolean
}) {
  const { state } = useAuth()
  const user =
    state.status === "signed-in" && !state.recovery ? state.user : null
  const offered =
    mode === "onboarding" &&
    user &&
    readFocusOnboarding(browserOnboardingStorage, user.id) === "offered"
  const redirect =
    state.status !== "loading" && (mode === "landing" ? !!user : !offered)

  useEffect(() => {
    document.getElementById("root")?.removeAttribute("data-restoring-account")
  }, [])

  useEffect(() => {
    if (redirect) navigate("/app", true)
  }, [redirect])

  if (state.status === "loading" || redirect) {
    return (
      <main id="main-content" className="content-shell account-sync-loading">
        <p role="status">Opening Flodoro…</p>
      </main>
    )
  }
  if (offered && user) {
    return (
      <FocusOnboarding
        key={user.id}
        userId={user.id}
        reduceMotion={reduceMotion}
      />
    )
  }
  return children
}
