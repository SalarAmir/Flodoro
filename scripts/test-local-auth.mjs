import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import { setTimeout } from "node:timers/promises"
import { createClient } from "@supabase/supabase-js"

function loopbackOrigin(value) {
  const parsed = new URL(value)
  assert(
    parsed.protocol === "http:" &&
      (parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost") &&
      parsed.origin === value,
    "Auth integration tests require a loopback-only origin"
  )
  return parsed.origin
}

const api = loopbackOrigin(
  process.env.VITE_SUPABASE_URL ?? "http://127.0.0.1:54321"
)
const mailpit = loopbackOrigin(
  process.env.FLODORO_MAILPIT_URL ?? "http://127.0.0.1:54324"
)
const callback = "http://127.0.0.1:5173/auth/callback"
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
assert(
  key?.startsWith("sb_publishable_"),
  "Set the local publishable key in .env.local"
)

const storage = new Map()
const client = () =>
  createClient(api, key, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      flowType: "pkce",
      storage: {
        getItem: (name) => storage.get(name) ?? null,
        setItem: (name, value) => {
          storage.set(name, value)
        },
        removeItem: (name) => {
          storage.delete(name)
        },
      },
    },
  })

const email = `flodoro-qa-${randomUUID()}@example.test`
const password = "Local-auth-check!123"
const nextPassword = "Local-auth-reset!456"

async function openEmail(subject) {
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const inbox = new URL("/api/v1/search", mailpit)
    inbox.searchParams.set("query", `to:${email}`)
    const response = await fetch(inbox, { signal: AbortSignal.timeout(5000) })
    assert(response.ok, "Mailpit inbox request failed")
    const { messages } = await response.json()
    const summary = messages?.find((message) => message.Subject === subject)
    if (!summary) {
      await setTimeout(200)
      continue
    }

    const messageResponse = await fetch(
      new URL(`/api/v1/message/${encodeURIComponent(summary.ID)}`, mailpit),
      {
        signal: AbortSignal.timeout(5000),
      }
    )
    assert(messageResponse.ok, "Could not read the test email")
    const message = await messageResponse.json()
    const raw = message.HTML.match(/href="([^"]+)"/)?.[1]?.replaceAll(
      "&amp;",
      "&"
    )
    assert(raw, "The email did not contain a confirmation link")
    const link = new URL(raw)
    assert(
      link.origin === api,
      "The email link must use the local Supabase endpoint"
    )
    const verified = await fetch(link, {
      redirect: "manual",
      signal: AbortSignal.timeout(5000),
    })
    const location = verified.headers.get("location")
    assert(
      verified.status >= 300 && verified.status < 400 && location,
      "Auth did not redirect after verification"
    )
    const redirected = new URL(location)
    assert(
      redirected.origin + redirected.pathname === callback,
      "Auth redirected to an unexpected destination"
    )
    const code = redirected.searchParams.get("code")
    assert(code, "Auth did not issue a PKCE code")
    return code
  }
  throw new Error("The requested test email did not arrive in Mailpit.")
}

const { auth } = client()
const signup = await auth.signUp({
  email,
  password,
  options: { emailRedirectTo: callback },
})
assert(
  !signup.error && signup.data.user && !signup.data.session,
  "Signup must require email confirmation"
)
const unverified = await auth.signInWithPassword({ email, password })
assert(
  unverified.error?.code === "email_not_confirmed",
  "An unverified password login was accepted"
)

const verified = await auth.exchangeCodeForSession(
  await openEmail("Confirm your Flodoro account")
)
assert(
  !verified.error && verified.data.user?.email_confirmed_at,
  "PKCE verification must authenticate the confirmed user"
)
const restored = await client().auth.getSession()
assert(
  !restored.error && restored.data.session?.user.id === verified.data.user.id,
  "The saved auth session did not restore"
)
const refreshToken = restored.data.session.refresh_token
assert(!(await auth.signOut({ scope: "local" })).error, "Logout failed")
assert(
  !(await auth.getSession()).data.session,
  "Logout did not clear the session"
)
const revoked = await auth.refreshSession({ refresh_token: refreshToken })
assert(
  revoked.error && !revoked.data.session,
  "A revoked refresh token restored a session"
)
const invalid = await auth.signInWithPassword({
  email,
  password: "incorrect-password",
})
assert(
  invalid.error?.code === "invalid_credentials",
  "Invalid credentials were accepted"
)
assert(
  !(await auth.signInWithPassword({ email, password })).error,
  "Password login failed"
)
assert(
  !(await auth.signOut({ scope: "local" })).error,
  "Logout before recovery failed"
)

const reset = await auth.resetPasswordForEmail(email, { redirectTo: callback })
assert(!reset.error, "Password reset request failed")
let sawRecovery = false
const recoveryListener = auth.onAuthStateChange((event) => {
  if (event === "PASSWORD_RECOVERY") sawRecovery = true
})
const recovery = await auth.exchangeCodeForSession(
  await openEmail("Reset your Flodoro password")
)
recoveryListener.data.subscription.unsubscribe()
assert(
  !recovery.error && sawRecovery,
  "The recovery link did not create a recovery session"
)
assert(
  !(await auth.updateUser({ password: nextPassword })).error,
  "Password update failed"
)
assert(
  !(await auth.signOut({ scope: "local" })).error,
  "Logout after password update failed"
)
assert(
  (await auth.signInWithPassword({ email, password })).error?.code ===
    "invalid_credentials",
  "The old password still worked"
)
assert(
  !(await auth.signInWithPassword({ email, password: nextPassword })).error,
  "Sign-in with the new password failed"
)
assert(!(await auth.signOut({ scope: "local" })).error, "Final logout failed")
console.log(
  "Local Auth verified signup, confirmation, login, restoration, logout, revoked refresh, and password recovery."
)
