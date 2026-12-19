import type { Session, SupabaseClient } from "@supabase/supabase-js"
import {
  readFocusOnboarding,
  saveFocusOnboarding,
  type OnboardingStorage,
} from "./onboarding"

type AuthApi = Pick<
  SupabaseClient["auth"],
  | "onAuthStateChange"
  | "signUp"
  | "signInWithPassword"
  | "signOut"
  | "resetPasswordForEmail"
  | "exchangeCodeForSession"
  | "updateUser"
>

export type AuthState =
  | { status: "loading" }
  | { status: "guest"; expired: boolean }
  | {
      status: "signed-in"
      user: { id: string; email: string | null }
      recovery: boolean
    }

export const loadingAuth: AuthState = { status: "loading" }
export const guestAuth: AuthState = { status: "guest", expired: false }
export const minimumPasswordLength = 12

export function authErrorMessage(error: unknown) {
  const code =
    error && typeof error === "object" && "code" in error ? error.code : null
  switch (code) {
    case "invalid_credentials":
      return "Check your email and password and try again."
    case "email_not_confirmed":
      return "Confirm your email using the link in your inbox, then sign in."
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Too many requests. Wait a minute and try again."
    case "same_password":
      return "Choose a password different from your current one."
    case "weak_password":
      return "Choose a stronger password with at least 12 characters."
    case "signup_disabled":
      return "New accounts are currently closed."
    case "unexpected_signup_session":
      return "Email verification is temporarily unavailable. Try again later."
    case "recovery_required":
      return "Request a fresh password reset link to continue."
    default:
      return "Flodoro couldn’t complete that request. Check your connection and try again."
  }
}

export function createAuth(
  api: AuthApi,
  redirectTo: string,
  onboarding?: OnboardingStorage
) {
  let snapshot: AuthState = loadingAuth
  let session: Session | null = null
  let recoveryToken: string | null = null
  let callbackPending = false
  let callbackRecoveryToken: string | null = null
  let signingOut = false
  const listeners = new Set<() => void>()

  function publish(expired = false) {
    snapshot = session?.user.email_confirmed_at
      ? {
          status: "signed-in",
          user: { id: session.user.id, email: session.user.email ?? null },
          recovery: session.access_token === recoveryToken,
        }
      : { status: "guest", expired }
    for (const listener of listeners) listener()
  }

  api.onAuthStateChange((event, next) => {
    const expired =
      event === "SIGNED_OUT" && snapshot.status === "signed-in" && !signingOut
    if (!next || next.access_token !== session?.access_token)
      recoveryToken = null
    if (callbackPending && event === "PASSWORD_RECOVERY") {
      callbackRecoveryToken = next?.access_token ?? null
    }
    session = next
    publish(expired)
  })

  async function signOut() {
    signingOut = true
    try {
      const { error } = await api.signOut({ scope: "local" })
      if (error) throw error
    } finally {
      signingOut = false
    }
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    getSnapshot: () => snapshot,
    async signup(email: string, password: string) {
      const { data, error } = await api.signUp({
        email,
        password,
        options: { emailRedirectTo: redirectTo },
      })
      if (error) throw error
      if (data.session) {
        await signOut()
        throw { code: "unexpected_signup_session" }
      }
      const user = data.user
      if (
        user?.identities?.length &&
        readFocusOnboarding(onboarding, user.id) === null
      )
        saveFocusOnboarding(onboarding, user.id, "awaiting-verification")
    },
    async login(email: string, password: string) {
      const { data, error } = await api.signInWithPassword({ email, password })
      if (error) throw error
      if (!data.user.email_confirmed_at) {
        await signOut()
        throw { code: "email_not_confirmed" }
      }
    },
    signOut,
    async requestReset(email: string) {
      const { error } = await api.resetPasswordForEmail(email, { redirectTo })
      if (error) throw error
    },
    async exchangeCallback(
      code: string | null
    ): Promise<"confirmed" | "onboarding" | "recovery"> {
      if (!code || callbackPending) throw { code: "missing_code" }
      callbackPending = true
      try {
        const { error, data } = await api.exchangeCodeForSession(code)
        if (error || !data.session?.user.email_confirmed_at)
          throw error ?? { code: "email_not_confirmed" }
        if (data.session.access_token !== callbackRecoveryToken) {
          const { id } = data.session.user
          if (
            readFocusOnboarding(onboarding, id) === "awaiting-verification" &&
            saveFocusOnboarding(onboarding, id, "offered")
          )
            return "onboarding"
          return "confirmed"
        }
        recoveryToken = callbackRecoveryToken
        publish()
        return "recovery"
      } finally {
        callbackPending = false
        callbackRecoveryToken = null
      }
    },
    async updatePassword(password: string) {
      if (!recoveryToken || session?.access_token !== recoveryToken) {
        throw { code: "recovery_required" }
      }
      const { error } = await api.updateUser({ password })
      if (error) throw error
      recoveryToken = null
      publish()
    },
  }
}
