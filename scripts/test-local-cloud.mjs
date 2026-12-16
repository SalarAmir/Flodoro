import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import { setTimeout as sleep } from "node:timers/promises"
import { createClient } from "@supabase/supabase-js"

const origin = "http://127.0.0.1:54321"
const publishable = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const secret = process.env.FLODORO_LOCAL_TEST_SECRET_KEY
assert(
  publishable?.startsWith("sb_publishable_") &&
    secret?.startsWith("sb_secret_"),
  "Set credentials for the loopback test stack"
)
const auth = {
  persistSession: false,
  autoRefreshToken: false,
  detectSessionInUrl: false,
}
const admin = createClient(origin, secret, { auth })
const accounts = []

async function createAccount() {
  const email = `cloud-qa-${randomUUID()}@example.test`
  const password = `Local-QA-${randomUUID()}`
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })
  assert(!error && data.user, "Local test account creation failed")
  accounts.push(data.user.id)
  return { email, password, id: data.user.id }
}

async function signIn(account) {
  const client = createClient(origin, publishable, { auth })
  const result = await client.auth.signInWithPassword({
    email: account.email,
    password: account.password,
  })
  assert(!result.error, "Local sign-in failed")
  return async (
    action = "sync",
    revision,
    payload = {},
    operation = randomUUID()
  ) => {
    const { data, error } = await client.rpc("cloud_session", {
      p_user: account.id,
      p_action: action,
      p_revision: revision,
      p_payload: payload,
      p_operation: operation,
    })
    assert(!error && data?.userId === account.id, "Authenticated RPC failed")
    return data
  }
}

const rev = (state) => state.progression.revision
function ok(state) {
  assert.equal(state.error, null)
  return state
}
function race(first, second) {
  assert.deepEqual([first.error, second.error].sort(), [null, "stale_revision"])
  return first.error ? second : first
}

try {
  const accountA = await createAccount()
  const accountB = await createAccount()
  const [a, a2, b, b2] = await Promise.all([
    signIn(accountA),
    signIn(accountA),
    signIn(accountB),
    signIn(accountB),
  ])
  const initial = ok(await a())
  const range = ok(
    await a("set-range", rev(initial), { range: { min: 1, max: 1 } })
  )
  const discovery = { missionId: "quiet", sceneId: "greenhouse" }
  const draft = ok(await a("prepare", rev(range), { discovery }))
  const work = {
    sessionId: draft.session.id,
    minutes: 1,
    mode: "pausable",
    discovery,
  }
  const running = race(
    ...(await Promise.all([
      a("start-work", rev(draft), work),
      a2("start-work", rev(draft), work),
    ]))
  )
  assert.equal((await a2()).session.id, running.session.id)
  const paused = race(
    ...(await Promise.all([
      a("pause", rev(running), work),
      a2("pause", rev(running), work),
    ]))
  )
  assert.equal(paused.session.status, "paused")
  const resumed = race(
    ...(await Promise.all([
      a("resume", rev(paused), work),
      a2("resume", rev(paused), work),
    ]))
  )
  assert.equal((await a("complete", rev(resumed), work)).error, "not_elapsed")

  const empty = ok(await b())
  assert.deepEqual(empty.history, [])
  const importId = randomUUID()
  const importOp = randomUUID()
  const baseline = {
    importId,
    version: 1,
    focusMinutes: 122,
    completedSessions: 4,
    restCredits: 51,
    retreatPoints: 22,
    retreatTokens: 1,
    history: [
      {
        id: "local-1",
        minutes: 26,
        outcome: "elapsed",
        finishedAt: Date.now() - 600000,
        missionId: "quiet",
        sceneId: "greenhouse",
      },
    ],
  }
  const invalid = await b("import-guest", rev(empty), {
    ...baseline,
    restCredits: -3,
  })
  assert.equal(invalid.error, "invalid_import")
  assert.equal((await b()).progression.focus_minutes, 0)
  const imported = ok(await b("import-guest", rev(empty), baseline, importOp))
  const replay = ok(await b2("import-guest", rev(empty), baseline, importOp))
  assert.equal(replay.progression.focus_minutes, 122)
  assert.equal(replay.history.length, 1)
  assert.equal(replay.history[0].actual_ms, null)
  assert.equal(
    (
      await b("import-guest", rev(imported), {
        ...baseline,
        importId: randomUUID(),
      })
    ).error,
    "account_has_progress"
  )
  const restOp = randomUUID()
  const regular = race(
    ...(await Promise.all([
      b("start-break", rev(imported), { minutes: 5 }, restOp),
      b2("start-break", rev(imported), { minutes: 5 }),
    ]))
  )
  assert.equal(regular.progression.rest_credits, 36)
  const ended = ok(
    await b("end", rev(regular), { sessionId: regular.session.id })
  )
  const idle = ok(
    await b("acknowledge", rev(ended), { sessionId: regular.session.id })
  )
  const retreat = race(
    ...(await Promise.all([
      b("start-rest", rev(idle)),
      b2("start-rest", rev(idle)),
    ]))
  )
  assert.equal(retreat.progression.rest_credits, 36)
  assert.equal(retreat.progression.retreat_tokens, 0)
  assert.equal(retreat.session.planned_minutes, 20)
  console.log(
    "Concurrent starts, pause/resume, both redemptions, and legacy retry passed. Waiting for the real server deadline."
  )

  await sleep(
    Math.max(0, Date.parse(resumed.session.deadline) - Date.now()) + 500
  )
  const [complete, duplicate] = await Promise.all([a(), a2()])
  for (const result of [complete, duplicate]) {
    assert.equal(result.progression.completed_sessions, 1)
    assert.equal(result.progression.rest_credits, 1)
    assert.equal(result.progression.retreat_points, 1)
    assert.equal(result.session.receipt.xpGained, 11)
    assert.deepEqual(result.keepsakes, ["leaf"])
  }
  console.log(
    "Concurrent real-deadline reconciliation awarded XP, credits, retreat progress, and keepsakes once."
  )
} finally {
  for (const id of accounts) await admin.auth.admin.deleteUser(id)
}
