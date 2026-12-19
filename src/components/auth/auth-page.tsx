import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react"
import { ArrowRight, Eye, EyeOff, MailCheck } from "lucide-react"
import { Input } from "@/components/ui/input"
import {
  Action,
  LanternMark,
  SceneImage,
  sceneColors,
} from "@/components/flodoro/primitives"
import { navigate, RouteLink } from "@/components/flodoro/route-link"
import { useAuth } from "@/hooks/use-auth"
import {
  authErrorMessage,
  minimumPasswordLength,
  type createAuth,
} from "@/lib/backend/auth"
import { sceneFor } from "@/lib/environments"
import type { AccountRoute } from "@/lib/routes"
import { AccountSettings } from "./account-settings"
import "./auth.css"

const headings = {
  login: "Welcome back to your world.",
  signup: "Make your progress yours.",
  forgotPassword: "Forgot your password?",
  resetPassword: "Choose a new password.",
  authCallback: "Check your email link.",
  account: "Your Flodoro account.",
} satisfies Record<AccountRoute, string>

const observatory = sceneFor("moonlit-observatory")

function AuthLayout({
  route,
  signedIn,
  children,
}: {
  route: AccountRoute
  signedIn: boolean
  children: ReactNode
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])
  const scene = route === "signup" ? sceneFor("enchanted-forest") : observatory

  return (
    <main id="main-content" className="auth-shell">
      <RouteLink href="/" className="auth-brand">
        <LanternMark /> Flodoro
      </RouteLink>
      <div className="auth-room">
        <div className="auth-art" aria-hidden="true" style={sceneColors(scene)}>
          <SceneImage
            scene={scene}
            loading="eager"
            sizes="(max-width: 42rem) 100vw, 470px"
          />
          <span className="auth-art-caption">{scene.name}</span>
        </div>
        <section className="auth-panel" aria-labelledby="account-heading">
          <h1 id="account-heading" ref={heading} tabIndex={-1}>
            {headings[route]}
          </h1>
          {children}
          <RouteLink className="auth-guest" href="/app">
            {signedIn ? "Back to focus" : "Continue as guest"}
          </RouteLink>
        </section>
      </div>
    </main>
  )
}

type FormMode = "login" | "signup" | "forgotPassword" | "resetPassword"
const tasks = {
  login: "Sign in",
  signup: "Create account",
  forgotPassword: "Send reset link",
  resetPassword: "Save new password",
} satisfies Record<FormMode, string>

function CredentialsForm({
  mode,
  auth,
  signupEnabled,
  recoveryAvailable,
}: {
  mode: FormMode
  auth: ReturnType<typeof createAuth>
  signupEnabled: boolean
  recoveryAvailable: boolean
}) {
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [done, setDone] = useState(false)
  const pending = useRef(false)
  const newPassword = mode === "signup" || mode === "resetPassword"

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current) return
    const form = new FormData(event.currentTarget)
    const email = String(form.get("email") ?? "").trim()
    const password = String(form.get("password") ?? "")
    pending.current = true
    setBusy(true)
    setError("")
    try {
      switch (mode) {
        case "login":
          await auth.login(email, password)
          navigate("/app", true)
          break
        case "signup":
          await auth.signup(email, password)
          setDone(true)
          break
        case "forgotPassword":
          await auth.requestReset(email)
          setDone(true)
          break
        case "resetPassword":
          await auth.updatePassword(password)
          setDone(true)
          break
      }
    } catch (failure) {
      setError(authErrorMessage(failure))
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  if (done) {
    const message =
      mode === "signup"
        ? "Check your inbox for a verification link. Open it in this browser."
        : mode === "forgotPassword"
          ? "If an account exists for that address, a reset link is on its way. Open it in this browser."
          : "Your password was updated."
    return (
      <>
        <div className="auth-success" role="status">
          <MailCheck aria-hidden="true" />
          <p>{message}</p>
        </div>
        <RouteLink
          primary
          href={mode === "resetPassword" ? "/account" : "/login"}
        >
          {mode === "resetPassword"
            ? "Open account settings"
            : "Back to sign in"}
        </RouteLink>
      </>
    )
  }

  if (mode === "resetPassword" && !recoveryAvailable) {
    return (
      <>
        <p>
          Open a fresh recovery link from your inbox to choose a new password.
        </p>
        <RouteLink primary href="/forgot-password">
          Request a reset link
        </RouteLink>
      </>
    )
  }

  return (
    <>
      {mode === "signup" && (
        <p>
          Every focus session is a little adventure. Keep your progress, rewards
          and discoveries in one place.
        </p>
      )}
      {mode === "login" && <p>Pick up where you left off.</p>}
      {mode === "forgotPassword" && (
        <p>Enter the email address you use for Flodoro.</p>
      )}
      <form
        className="auth-form"
        onSubmit={(event) => void submit(event)}
        aria-busy={busy}
      >
        {mode !== "resetPassword" && (
          <div className="auth-field">
            <label htmlFor="auth-email">Email address</label>
            <Input
              className="fd-input"
              id="auth-email"
              type="email"
              name="email"
              autoComplete={mode === "login" ? "username" : "email"}
              maxLength={254}
              required
            />
          </div>
        )}
        {mode !== "forgotPassword" && (
          <div className="auth-field">
            <label htmlFor="auth-password">
              {mode === "resetPassword" ? "New password" : "Password"}
            </label>
            <div className="auth-password">
              <Input
                id="auth-password"
                className="fd-input"
                type={visible ? "text" : "password"}
                name="password"
                autoComplete={newPassword ? "new-password" : "current-password"}
                minLength={newPassword ? minimumPasswordLength : undefined}
                aria-describedby={newPassword ? "password-hint" : undefined}
                required
              />
              <Action
                className="auth-password-toggle"
                onClick={() => setVisible(!visible)}
                aria-label={visible ? "Hide password" : "Show password"}
              >
                {visible ? (
                  <EyeOff aria-hidden="true" />
                ) : (
                  <Eye aria-hidden="true" />
                )}
              </Action>
            </div>
            {newPassword && (
              <p id="password-hint" className="field-help">
                Use at least {minimumPasswordLength} characters.
              </p>
            )}
          </div>
        )}
        {error && (
          <p role="alert" className="field-error">
            {error}
          </p>
        )}
        <Action className="auth-submit" type="submit" primary disabled={busy}>
          {busy ? "One moment…" : tasks[mode]} <ArrowRight aria-hidden="true" />
        </Action>
      </form>
      <div className="auth-links">
        {mode === "login" ? (
          <>
            <RouteLink href="/forgot-password">Forgot password?</RouteLink>
            {signupEnabled && (
              <RouteLink href="/signup">Create account</RouteLink>
            )}
          </>
        ) : (
          mode !== "resetPassword" && (
            <RouteLink href="/login">Sign in</RouteLink>
          )
        )}
      </div>
      {mode === "signup" && (
        <p className="auth-privacy">
          <a href="/privacy">How Flodoro handles your data</a>
        </p>
      )}
    </>
  )
}

function AuthCallback({
  auth,
  readAuthCode,
}: {
  auth: ReturnType<typeof createAuth>
  readAuthCode?: () => string | null
}) {
  const request = useRef<ReturnType<typeof auth.exchangeCallback> | null>(null)
  const [outcome, setOutcome] = useState<"confirmed" | "invalid" | null>(null)
  useEffect(() => {
    let active = true
    request.current ??= auth.exchangeCallback(readAuthCode?.() ?? null)
    void request.current.then(
      (result) => {
        if (!active) return
        if (result === "recovery") navigate("/reset-password", true)
        else if (result === "onboarding") navigate("/onboarding", true)
        else setOutcome("confirmed")
      },
      () => {
        if (active) setOutcome("invalid")
      }
    )
    return () => {
      active = false
    }
  }, [auth, readAuthCode])

  if (outcome === "confirmed") {
    return (
      <>
        <p role="status">Email confirmed. Your account is ready.</p>
        <RouteLink primary href="/app">
          Open Flodoro
        </RouteLink>
      </>
    )
  }
  if (outcome === "invalid") {
    return (
      <>
        <p role="alert">
          This link couldn’t be verified. Open the newest email in the same
          browser where you made the request.
        </p>
        <div className="auth-links">
          <RouteLink href="/login">Sign in</RouteLink>
          <RouteLink href="/forgot-password">Request a reset link</RouteLink>
        </div>
      </>
    )
  }
  return <p role="status">Checking your link…</p>
}

export default function AuthPage({
  route,
  readAuthCode,
}: {
  route: AccountRoute
  readAuthCode?: () => string | null
}) {
  const { backend, state } = useAuth()
  const [deleted, setDeleted] = useState(false)
  let content: ReactNode
  if (!backend) {
    content = (
      <p>
        Accounts are unavailable here. You can still start a focus session and
        keep your progress in this browser.
      </p>
    )
  } else if (deleted) {
    content = (
      <p role="status">
        Account deleted. Your local guest progress is still here.
      </p>
    )
  } else if (route === "authCallback") {
    content = <AuthCallback auth={backend.auth} readAuthCode={readAuthCode} />
  } else if (state.status === "loading") {
    content = <p role="status">Checking your session…</p>
  } else if (route === "account") {
    content =
      state.status === "signed-in" ? (
        <AccountSettings
          key={state.user.id}
          client={backend.client}
          auth={backend.auth}
          user={state.user}
          onDeleted={() => setDeleted(true)}
        />
      ) : (
        <>
          <p>
            {state.expired
              ? "Your session ended. Sign in again to continue."
              : "Sign in to see your account settings."}
          </p>
          <RouteLink primary href="/login">
            Sign in
          </RouteLink>
        </>
      )
  } else if (route === "signup" && !backend.signupEnabled) {
    content = (
      <>
        <p>New accounts are currently closed.</p>
        <RouteLink primary href="/login">
          Sign in
        </RouteLink>
      </>
    )
  } else {
    content = (
      <CredentialsForm
        mode={route}
        auth={backend.auth}
        signupEnabled={backend.signupEnabled}
        recoveryAvailable={state.status === "signed-in" && state.recovery}
      />
    )
  }
  return (
    <AuthLayout
      route={route}
      signedIn={!deleted && state.status === "signed-in"}
    >
      {content}
    </AuthLayout>
  )
}
