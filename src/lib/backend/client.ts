import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { createAuth } from "./auth"
import { accountSessionKey, browserBackendConfig } from "./config"
import type { Database } from "./database.types"
import { browserOnboardingStorage } from "./onboarding"

let backend: {
  client: SupabaseClient<Database>
  auth: ReturnType<typeof createAuth>
  signupEnabled: boolean
} | null = null

export function getBrowserBackend() {
  const config = browserBackendConfig()
  if (!config) return null
  if (!backend) {
    const client = createClient<Database>(config.url, config.key, {
      auth: {
        flowType: "pkce",
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        storageKey: accountSessionKey(config.url),
      },
    })
    backend = {
      client,
      auth: createAuth(
        client.auth,
        config.redirectTo,
        browserOnboardingStorage
      ),
      signupEnabled: config.signupEnabled,
    }
  }
  return backend
}
