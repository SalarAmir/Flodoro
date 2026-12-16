import { useState } from "react"
import { ChevronDown, UserRound } from "lucide-react"
import { useAuth } from "@/hooks/use-auth"
import { Action } from "@/components/flodoro/primitives"
import { RouteLink } from "@/components/flodoro/route-link"
import { authErrorMessage } from "@/lib/backend/auth"

export default function AccountEntry() {
  const { backend, state } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  if (!backend || state.status === "loading") return null
  const { auth, signupEnabled } = backend
  async function signOut() {
    setBusy(true)
    setError("")
    try {
      await auth.signOut()
    } catch (failure) {
      setError(authErrorMessage(failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <nav className="account-navigation" aria-label="Account">
      {state.status === "guest" ? (
        <>
          {state.expired && (
            <span role="status">Sign in again to open your account.</span>
          )}
          <RouteLink href="/login">Sign in</RouteLink>
          {signupEnabled && (
            <RouteLink href="/signup">Create account</RouteLink>
          )}
        </>
      ) : (
        <details className="account-menu">
          <summary className="fd-button">
            <UserRound aria-hidden="true" /> Account{" "}
            <ChevronDown aria-hidden="true" />
          </summary>
          <div className="account-menu-panel">
            <RouteLink href="/account">Account settings</RouteLink>
            <Action onClick={() => void signOut()} disabled={busy}>
              {busy ? "Signing out…" : "Sign out"}
            </Action>
            {error && (
              <p className="field-error" role="alert">
                {error}
              </p>
            )}
          </div>
        </details>
      )}
    </nav>
  )
}
