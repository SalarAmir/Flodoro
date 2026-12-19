import { useEffect, useRef, useState } from "react"
import { Menu } from "@base-ui/react/menu"
import { ChevronDown, LogIn, LogOut, Settings2, UserRound } from "lucide-react"
import { useAuth } from "@/hooks/use-auth"
import { Action } from "@/components/flodoro/primitives"
import { RouteLink } from "@/components/flodoro/route-link"
import { authErrorMessage } from "@/lib/backend/auth"
import { membershipLabel, readEntitlement } from "@/lib/backend/entitlements"

type Backend = NonNullable<ReturnType<typeof useAuth>["backend"]>

function SignedInMenu({
  backend,
  onLogout,
}: {
  backend: Backend
  onLogout: () => void
}) {
  const [open, setOpen] = useState(false)
  const [membership, setMembership] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!open || membership) return
    const request = new AbortController()
    void readEntitlement(backend.client, request.signal).then(
      (entitlement) => {
        if (!request.signal.aborted) setMembership(membershipLabel(entitlement))
      },
      () => {}
    )
    return () => request.abort()
  }, [backend, membership, open])

  async function signOut() {
    setBusy(true)
    setError("")
    try {
      await backend.auth.signOut()
      onLogout()
    } catch (failure) {
      setError(authErrorMessage(failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Menu.Root open={open} onOpenChange={setOpen}>
      <Menu.Trigger
        render={<Action className="header-account" aria-label="Account" />}
      >
        <UserRound aria-hidden="true" />
        <span className="header-control-label">Account</span>
        <ChevronDown className="account-chevron" aria-hidden="true" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner
          align="end"
          sideOffset={8}
          className="account-menu-positioner"
        >
          <Menu.Popup
            className="account-menu-panel"
            aria-label="Account options"
          >
            {membership && (
              <p className="account-menu-membership">
                Membership · {membership}
              </p>
            )}
            <Menu.LinkItem href="/account" className="account-menu-item">
              <Settings2 aria-hidden="true" /> Account settings
            </Menu.LinkItem>
            <Menu.Item
              className="account-menu-item"
              disabled={busy}
              closeOnClick={false}
              onClick={() => void signOut()}
            >
              <LogOut aria-hidden="true" /> {busy ? "Signing out…" : "Sign out"}
            </Menu.Item>
            {error && (
              <p className="field-error" role="alert">
                {error}
              </p>
            )}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}

export default function AccountEntry() {
  const { backend, state } = useAuth()
  const signIn = useRef<HTMLAnchorElement>(null)

  if (!backend || state.status === "loading") return null
  if (state.status === "signed-in" && !state.recovery) {
    return (
      <SignedInMenu
        key={state.user.id}
        backend={backend}
        onLogout={() => requestAnimationFrame(() => signIn.current?.focus())}
      />
    )
  }
  return (
    <RouteLink
      ref={signIn}
      className="header-account"
      href="/login"
      aria-label="Sign in"
    >
      <LogIn aria-hidden="true" />{" "}
      <span className="header-control-label">Sign in</span>
    </RouteLink>
  )
}
