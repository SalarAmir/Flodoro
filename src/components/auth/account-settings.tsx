import { useEffect, useState, type FormEvent } from "react"
import type { SupabaseClient } from "@supabase/supabase-js"
import { Input } from "@/components/ui/input"
import { Action } from "@/components/flodoro/primitives"
import { navigate } from "@/components/flodoro/route-link"
import { authErrorMessage, type createAuth } from "@/lib/backend/auth"
import type { Database } from "@/lib/backend/database.types"
import { membershipStatus, readEntitlement } from "@/lib/backend/entitlements"
import { readProfile, updateDisplayName } from "@/lib/backend/profiles"
import { AccountDataControls } from "./account-data-controls"

type Account = {
  displayName: string
  entitlement: Awaited<ReturnType<typeof readEntitlement>>
}

export function AccountSettings({
  client,
  auth,
  user,
  onDeleted,
}: {
  client: SupabaseClient<Database>
  auth: ReturnType<typeof createAuth>
  user: { id: string; email: string | null }
  onDeleted: () => void
}) {
  const [account, setAccount] = useState<Account | null>(null)
  const [displayName, setDisplayName] = useState("")
  const [loadError, setLoadError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [pending, setPending] = useState<"save" | "signout" | null>(null)
  const [openedAt] = useState(Date.now)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  useEffect(() => {
    const request = new AbortController()
    void Promise.all([
      readProfile(client, request.signal),
      readEntitlement(client, request.signal),
    ]).then(
      ([profile, entitlement]) => {
        if (request.signal.aborted) return
        const name = profile.display_name ?? ""
        setAccount({ displayName: name, entitlement })
        setDisplayName(name)
      },
      () => {
        if (!request.signal.aborted) setLoadError(true)
      }
    )
    return () => request.abort()
  }, [client, attempt])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending("save")
    setMessage("")
    setError("")
    try {
      const profile = await updateDisplayName(client, user.id, displayName)
      const saved = profile.display_name ?? ""
      setDisplayName(saved)
      setAccount((previous) => previous && { ...previous, displayName: saved })
      setMessage("Display name saved.")
    } catch (failure) {
      setError(authErrorMessage(failure))
    } finally {
      setPending(null)
    }
  }

  async function signOut() {
    setPending("signout")
    setError("")
    try {
      await auth.signOut()
      navigate("/app", true)
    } catch (failure) {
      setError(authErrorMessage(failure))
      setPending(null)
    }
  }

  const entitlement = account?.entitlement
  const status = membershipStatus(entitlement ?? null, openedAt)
  const planLabel = {
    free: "Free",
    active: "Flodoro+ · Active",
    canceled: "Flodoro+ · Access continues until expiry",
    expired: "Flodoro+ · Expired",
    revoked: "Flodoro+ · Inactive",
  }[status]

  return (
    <>
      <dl className="account-summary">
        <div>
          <dt>Email</dt>
          <dd>{user.email ?? "Unavailable"}</dd>
        </div>
        <div>
          <dt>Membership</dt>
          <dd>{entitlement ? planLabel : "Unavailable"}</dd>
        </div>
      </dl>
      {loadError ? (
        <div>
          <p role="alert" className="field-error">
            Account details couldn’t load.
          </p>
          <Action
            onClick={() => {
              setLoadError(false)
              setAttempt(attempt + 1)
            }}
          >
            Try again
          </Action>
        </div>
      ) : account ? (
        <form className="auth-form" onSubmit={(event) => void save(event)}>
          <label htmlFor="display-name">
            Display name <span>(optional)</span>
          </label>
          <Input
            className="fd-input"
            id="display-name"
            autoComplete="nickname"
            maxLength={60}
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
          />
          <Action
            type="submit"
            primary
            disabled={
              pending !== null || displayName.trim() === account.displayName
            }
          >
            {pending === "save" ? "Saving…" : "Save display name"}
          </Action>
        </form>
      ) : (
        <p role="status">Loading account details…</p>
      )}
      {message && <p role="status">{message}</p>}
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
      <AccountDataControls
        client={client}
        auth={auth}
        user={user}
        onDeleted={onDeleted}
      />
      <section className="account-management" aria-label="Account management">
        <p>
          Sign back in to recover account sessions and rewards. Guest progress
          stays in this browser.
        </p>
        <Action onClick={() => void signOut()} disabled={pending !== null}>
          {pending === "signout" ? "Signing out…" : "Sign out"}
        </Action>
      </section>
    </>
  )
}
