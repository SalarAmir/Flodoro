import { describe, expect, it, vi } from "vitest"
import {
  AuthApiError,
  type AuthChangeEvent,
  type Session,
  type SupabaseClient,
} from "@supabase/supabase-js"
import { authErrorMessage, createAuth } from "./auth"
import { captureAuthCode } from "./callback"
import { readBackendConfig } from "./config"
import { readFocusOnboarding, saveFocusOnboarding } from "./onboarding"

const redirect = "http://127.0.0.1:5173/auth/callback"
const session: Session = {
  access_token: "mock-access",
  refresh_token: "mock-refresh",
  expires_in: 3600,
  token_type: "bearer",
  user: {
    id: "test-user",
    email: "alder@example.test",
    email_confirmed_at: "2026-12-16T00:00:00Z",
    created_at: "2026-12-16T00:00:00Z",
    aud: "authenticated",
    app_metadata: {},
    user_metadata: {},
  },
}

function authFixture() {
  let eventHandler: (
    event: AuthChangeEvent,
    session: Session | null
  ) => void = () => {}
  const emit = (event: AuthChangeEvent, next: Session | null) =>
    eventHandler(event, next)
  type Api = SupabaseClient["auth"]
  const api = {
    onAuthStateChange: vi.fn<Api["onAuthStateChange"]>((callback) => {
      eventHandler = callback
      return {
        data: { subscription: { id: "test", unsubscribe: () => {}, callback } },
      }
    }),
    signUp: vi.fn<Api["signUp"]>().mockResolvedValue({
      data: { session: null, user: session.user },
      error: null,
    }),
    signInWithPassword: vi.fn<Api["signInWithPassword"]>().mockResolvedValue({
      data: { session, user: session.user },
      error: null,
    }),
    signOut: vi.fn<Api["signOut"]>().mockImplementation(async () => {
      emit("SIGNED_OUT", null)
      return { error: null }
    }),
    resetPasswordForEmail: vi
      .fn<Api["resetPasswordForEmail"]>()
      .mockResolvedValue({ data: {}, error: null }),
    exchangeCodeForSession: vi
      .fn<Api["exchangeCodeForSession"]>()
      .mockResolvedValue({
        data: { session, user: session.user },
        error: null,
      }),
    updateUser: vi
      .fn<Api["updateUser"]>()
      .mockResolvedValue({ data: { user: session.user }, error: null }),
  }
  return { api, emit, auth: createAuth(api, redirect) }
}

describe("optional backend configuration", () => {
  const env = {
    VITE_FLODORO_ACCOUNTS_ENABLED: "true",
    VITE_SUPABASE_URL: "https://example.supabase.co",
    VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
  }
  it("uses guest mode for missing configuration or server credentials", () => {
    expect(readBackendConfig({}, "https://flodoro.app")).toBeNull()
    expect(
      readBackendConfig(
        { ...env, VITE_SUPABASE_PUBLISHABLE_KEY: "sb_secret_test" },
        "https://flodoro.app"
      )
    ).toBeNull()
    expect(readBackendConfig(env, "https://other.example")).toBeNull()
    expect(
      readBackendConfig(
        { ...env, VITE_FLODORO_ACCOUNTS_ENABLED: "false" },
        "https://flodoro.app"
      )
    ).toBeNull()
  })

  it("restricts redirects and makes hosted signup an explicit opt-in", () => {
    expect(readBackendConfig(env, "https://flodoro.app")).toMatchObject({
      redirectTo: "https://flodoro.app/auth/callback",
      signupEnabled: false,
    })
    expect(readBackendConfig(env, "http://127.0.0.1:5173")?.signupEnabled).toBe(
      false
    )
    expect(
      readBackendConfig(
        { ...env, VITE_SUPABASE_SIGNUP_ENABLED: "true" },
        "https://flodoro.app"
      )?.signupEnabled
    ).toBe(true)
    expect(
      readBackendConfig(
        { ...env, VITE_SUPABASE_URL: "http://127.0.0.1:54321" },
        "http://127.0.0.1:5173"
      )
    ).toMatchObject({
      signupEnabled: true,
      redirectTo: redirect,
    })
    expect(
      readBackendConfig(
        { ...env, VITE_SUPABASE_URL: "http://127.0.0.1:54321" },
        "https://flodoro.app"
      )
    ).toBeNull()
  })
})

describe("auth adapter", () => {
  it("offers onboarding after verification only for the account that signed up", async () => {
    const { api, emit } = authFixture()
    const data = new Map<string, string>()
    const storage = {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => {
        data.set(key, value)
      },
    }
    const auth = createAuth(api, redirect, storage)
    const { id } = session.user
    api.signUp.mockResolvedValueOnce({
      data: {
        session: null,
        user: {
          ...session.user,
          identities: [
            {
              id: "identity",
              identity_id: "identity",
              user_id: id,
              provider: "email",
            },
          ],
        },
      },
      error: null,
    })
    await auth.signup("alder@example.test", "mock-password")
    expect(readFocusOnboarding(storage, id)).toBe("awaiting-verification")
    await expect(auth.exchangeCallback("verify")).resolves.toBe("onboarding")
    expect(readFocusOnboarding(storage, id)).toBe("offered")
    expect(readFocusOnboarding(storage, "someone-else")).toBeNull()
    saveFocusOnboarding(storage, id, "completed")
    await expect(auth.exchangeCallback("another-link")).resolves.toBe(
      "confirmed"
    )
    saveFocusOnboarding(storage, id, "awaiting-verification")
    api.exchangeCodeForSession.mockImplementationOnce(async () => {
      emit("PASSWORD_RECOVERY", session)
      return { data: { session, user: session.user }, error: null }
    })
    await expect(auth.exchangeCallback("recovery")).resolves.toBe("recovery")
    expect(readFocusOnboarding(storage, id)).toBe("awaiting-verification")
  })

  it("does not mark an obfuscated duplicate signup as a new account", async () => {
    const { api } = authFixture()
    const setItem = vi.fn()
    api.signUp.mockResolvedValueOnce({
      data: { session: null, user: { ...session.user, identities: [] } },
      error: null,
    })
    const auth = createAuth(api, redirect, { getItem: () => null, setItem })
    await auth.signup("alder@example.test", "mock-password")
    expect(setItem).not.toHaveBeenCalled()
  })

  it("requests verification with the fixed callback and refuses auto-confirmed signup", async () => {
    const { auth, api } = authFixture()
    await auth.signup("alder@example.test", "mock-password")
    expect(api.signUp).toHaveBeenCalledWith({
      email: "alder@example.test",
      password: "mock-password",
      options: { emailRedirectTo: redirect },
    })
    api.signUp.mockResolvedValueOnce({
      data: { session, user: session.user },
      error: null,
    })
    await expect(
      auth.signup("alder@example.test", "mock-password")
    ).rejects.toMatchObject({ code: "unexpected_signup_session" })
    expect(api.signOut).toHaveBeenCalledWith({ scope: "local" })
  })

  it("restores a session and distinguishes local logout from expiration", async () => {
    const { auth, api, emit } = authFixture()
    expect(auth.getSnapshot().status).toBe("loading")
    emit("INITIAL_SESSION", session)
    expect(auth.getSnapshot()).toMatchObject({
      status: "signed-in",
      user: { id: session.user.id },
    })
    emit("SIGNED_OUT", null)
    expect(auth.getSnapshot()).toEqual({ status: "guest", expired: true })
    await auth.login("alder@example.test", "mock-password")
    expect(api.signInWithPassword).toHaveBeenCalledWith({
      email: "alder@example.test",
      password: "mock-password",
    })
    emit("SIGNED_IN", session)
    await auth.signOut()
    expect(auth.getSnapshot()).toEqual({ status: "guest", expired: false })
  })

  it("strips callback parameters and uses the code once", async () => {
    const { auth, api } = authFixture()
    const replace = vi.fn()
    const read = captureAuthCode(
      redirect + "?code=confirmation&next=https%3A%2F%2Fother.example#fragment",
      replace
    )
    expect(replace).toHaveBeenCalledWith("/auth/callback")
    await expect(auth.exchangeCallback(read())).resolves.toBe("confirmed")
    await expect(auth.exchangeCallback(read())).rejects.toMatchObject({
      code: "missing_code",
    })
    expect(api.exchangeCodeForSession).toHaveBeenCalledExactlyOnceWith(
      "confirmation"
    )
  })

  it("requires a recovery exchange and consumes reset access after saving", async () => {
    const { auth, api, emit } = authFixture()
    emit("INITIAL_SESSION", session)
    await expect(
      auth.updatePassword("new-mock-password")
    ).rejects.toMatchObject({ code: "recovery_required" })
    await auth.requestReset("alder@example.test")
    expect(api.resetPasswordForEmail).toHaveBeenCalledExactlyOnceWith(
      "alder@example.test",
      { redirectTo: redirect }
    )
    api.exchangeCodeForSession.mockImplementationOnce(async () => {
      emit("PASSWORD_RECOVERY", session)
      return {
        data: { session, user: session.user },
        error: null,
      }
    })
    await expect(auth.exchangeCallback("recovery")).resolves.toBe("recovery")
    await auth.updatePassword("new-mock-password")
    expect(api.updateUser).toHaveBeenCalledExactlyOnceWith({
      password: "new-mock-password",
    })
    await expect(auth.updatePassword("second-password")).rejects.toMatchObject({
      code: "recovery_required",
    })
  })

  it("does not display raw responses for invalid credentials or network failures", async () => {
    const { auth, api } = authFixture()
    const error = new AuthApiError(
      "internal provider details",
      400,
      "invalid_credentials"
    )
    api.signInWithPassword.mockResolvedValueOnce({
      data: { session: null, user: null },
      error,
    })
    await expect(
      auth.login("alder@example.test", "mock-password")
    ).rejects.toBe(error)
    expect(authErrorMessage(error)).toBe(
      "Check your email and password and try again."
    )
    expect(
      authErrorMessage(new Error("internal provider details"))
    ).not.toContain("internal")
  })
})
