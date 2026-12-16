import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import { createClient } from "@supabase/supabase-js"

const origin = "http://127.0.0.1:54321"
const publishable = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const secret = process.env.FLODORO_LOCAL_TEST_SECRET_KEY
assert(publishable?.startsWith("sb_publishable_") && secret?.startsWith("sb_secret_"),
  "Set credentials for the loopback test stack")
const auth = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
const anonymous = createClient(origin, publishable, { auth })
const admin = createClient(origin, secret, { auth })
const ids = []

async function signUpFixture() {
  const credentials = {
    email: `account-qa-${randomUUID()}@example.test`,
    password: `Local-QA-${randomUUID()}`,
  }
  const result = await admin.auth.admin.createUser({ ...credentials, email_confirm: true })
  assert(!result.error && result.data.user, "Fixture creation failed")
  const id = result.data.user.id
  ids.push(id)
  const client = createClient(origin, publishable, { auth })
  const login = await client.auth.signInWithPassword(credentials)
  assert(!login.error, "Fixture sign-in failed")
  return { client, id, email: credentials.email, token: login.data.session.access_token }
}

try {
  const first = await signUpFixture()
  const second = await signUpFixture()
  const denied = await anonymous.rpc("export_account", { p_user: first.id })
  assert(denied.error, "Guest export should require authentication")
  const profiles = await second.client.from("profiles").select("id")
  assert(!profiles.error)
  assert.deepEqual(profiles.data, [{ id: second.id }])
  const other = await second.client.rpc("export_account", { p_user: first.id })
  assert.equal(other.error?.code, "42501")
  const crossDelete = await second.client.rpc("delete_account", {
    p_expected_user: first.id, p_confirmation: "DELETE",
  })
  assert.equal(crossDelete.error?.code, "42501")
  const upgrade = await first.client.from("entitlements").update({ plan: "plus" }).eq("user_id", first.id)
  assert.equal(upgrade.error?.code, "42501")

  const start = await first.client.rpc("cloud_session", { p_user: first.id })
  assert(!start.error)
  const lean = await first.client.rpc("cloud_session", {
    p_user: first.id, p_known_revision: start.data.progression.revision,
  })
  assert.equal(lean.data.unchanged, true)
  const exported = await first.client.rpc("export_account", { p_user: first.id })
  assert(!exported.error)
  assert.equal(exported.data.profile.email, first.email)
  assert(!JSON.stringify(exported.data).includes(second.email))
  assert.deepEqual(Object.keys(exported.data).sort(), [
    "exportedAt", "format", "guestImport", "keepsakes", "membership",
    "preferences", "profile", "progression", "rewardTransactions", "sessions", "version",
  ])
  const history = await first.client.rpc("account_history", {
    p_user: first.id, p_before: null, p_after_id: null,
  })
  assert.deepEqual(history.data, { items: [], hasMore: false })

  const remove = () => first.client.rpc("delete_account", {
    p_expected_user: first.id, p_confirmation: "DELETE",
  })
  const completed = await Promise.all([remove(), remove()])
  assert.deepEqual(completed.map(({ data }) => data), ["deleted", "deleted"])
  const remaining = await admin.auth.admin.getUserById(first.id)
  assert(remaining.error, "Deleted account still exists")
  const raw = await fetch(origin + "/rest/v1/rpc/export_account", {
    method: "POST",
    headers: {
      apikey: publishable,
      Authorization: `Bearer ${first.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ p_user: first.id }),
  })
  assert.equal(raw.status, 403, "Previously issued JWT can no longer export")
  console.log(`Account API verified. Cloud snapshot ${Buffer.byteLength(JSON.stringify(start.data))} B, unchanged ${Buffer.byteLength(JSON.stringify(lean.data))} B (JSON, before compression).`)
} finally {
  await Promise.all(ids.map((id) => admin.auth.admin.deleteUser(id)))
}
