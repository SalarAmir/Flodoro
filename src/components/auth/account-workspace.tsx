import { useEffect, useState, useSyncExternalStore } from "react"
import type { SupabaseClient } from "@supabase/supabase-js"
import App from "@/App"
import { Action } from "@/components/flodoro/primitives"
import { useAuth } from "@/hooks/use-auth"
import {
  createCloudTimerStore,
  readLocal,
  writeLocal,
  type SyncStatus,
} from "@/lib/backend/cloud-store"
import type { Database } from "@/lib/backend/database.types"
import { totalXp } from "@/lib/rewards"
import type { TimerStore } from "@/lib/timer-store"
import AccountEntry from "./account-entry"

const syncLabels: Record<SyncStatus, string> = {
  loading: "Opening account progress…",
  saved: "Progress saved",
  syncing: "Syncing…",
  offline: "Offline",
  pending: "Rewards pending",
  error: "Could not synchronize",
}

function CloudWorkspace({
  client,
  userId,
  guest,
  onLocal,
}: {
  client: SupabaseClient<Database>
  userId: string
  guest: TimerStore
  onLocal: () => void
}) {
  const [store] = useState(() => createCloudTimerStore(client, userId, guest))
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot)
  const sync = useSyncExternalStore(store.subscribe, store.getSync)
  const local = useSyncExternalStore(guest.subscribe, guest.getSnapshot)
  const decisionKey = `flodoro:account:${userId}:import-later`
  const [deferred, setDeferred] = useState(
    () => readLocal(decisionKey) === true
  )
  useEffect(() => store.connect(), [store])

  const active = "session" in snapshot.data.timer
  const hasLocalProgress =
    local.progression.completedSessions > 0 || local.history.length > 0
  const needsRetry =
    sync.status === "error" ||
    sync.status === "offline" ||
    sync.status === "pending"
  const notice = (
    <div className="account-sync">
      <p role="status">
        {syncLabels[sync.status]}
        {sync.message && ` · ${sync.message}`}
      </p>
      {needsRetry && (
        <Action onClick={() => void store.refresh()}>Retry</Action>
      )}
      {sync.ready && !active && (
        <Action className="inline-action" onClick={onLocal}>
          Use local guest mode
        </Action>
      )}
    </div>
  )

  if (!sync.ready)
    return (
      <main className="content-shell account-sync-loading">
        <h1>Opening your account</h1>
        {notice}
        <Action onClick={onLocal}>Use local guest mode</Action>
      </main>
    )

  const lobby = !active && (
    <div className="account-lobby-controls">
      {hasLocalProgress && !deferred && !sync.importId && (
        <section
          className="account-import"
          aria-labelledby="guest-import-heading"
        >
          <h2 id="guest-import-heading">Bring your adventure with you.</h2>
          {sync.hasProgress ? (
            <p>
              This account already has progress. Your guest copy stays in this
              browser.
            </p>
          ) : (
            <>
              <p>
                Copy your guest progress into this account. Your browser keeps
                its own copy.
              </p>
              <dl>
                <div>
                  <dt>Focus time</dt>
                  <dd>{local.progression.focusMinutes} min</dd>
                </div>
                <div>
                  <dt>XP</dt>
                  <dd>{totalXp(local.progression)}</dd>
                </div>
                <div>
                  <dt>Completed missions</dt>
                  <dd>{local.progression.completedSessions}</dd>
                </div>
                <div>
                  <dt>Keepsakes</dt>
                  <dd>{local.progression.unlockedIds.length}</dd>
                </div>
                <div>
                  <dt>Rest Credits</dt>
                  <dd>{local.restCredits.balance}</dd>
                </div>
                <div>
                  <dt>Special Retreat</dt>
                  <dd>
                    {local.rest.points}/100 · {local.rest.tokens}{" "}
                    {local.rest.tokens === 1 ? "token" : "tokens"}
                  </dd>
                </div>
              </dl>
              <Action
                primary
                disabled={
                  sync.status === "offline" ||
                  sync.status === "syncing" ||
                  "session" in local.data.timer
                }
                onClick={() => void store.importGuest()}
              >
                Import my progress
              </Action>
            </>
          )}
          <Action
            onClick={() => {
              writeLocal(decisionKey, true)
              setDeferred(true)
            }}
          >
            Not now
          </Action>
        </section>
      )}
      {hasLocalProgress && deferred && !sync.hasProgress && !sync.importId && (
        <Action
          onClick={() => {
            writeLocal(decisionKey, false)
            setDeferred(false)
          }}
        >
          Import guest progress
        </Action>
      )}
    </div>
  )
  return (
    <App
      timerStore={store}
      accountHeader={<AccountEntry />}
      account={{
        notice,
        lobby,
        saveLabel:
          sync.status === "saved"
            ? "Your progress syncs across devices."
            : sync.status === "syncing"
              ? "Your progress is syncing."
              : "Your latest progress is waiting to sync.",
        days: sync.days,
        older: sync.older,
        moreHistory: sync.moreHistory,
        loadingHistory: sync.loadingHistory,
        historyError: sync.historyError,
        loadOlder: () => void store.loadOlderHistory(),
      }}
    />
  )
}

function SignedInWorkspace({
  guest,
  client,
  userId,
}: {
  guest: TimerStore
  client: SupabaseClient<Database>
  userId: string
}) {
  const snapshot = useSyncExternalStore(guest.subscribe, guest.getSnapshot)
  const guestBusy = "session" in snapshot.data.timer
  const [waitForGuest, setWaitForGuest] = useState(guestBusy)
  const [local, setLocal] = useState(false)
  if (waitForGuest && !guestBusy) setWaitForGuest(false)
  if (local || (waitForGuest && guestBusy)) {
    return (
      <>
        {!guestBusy && (
          <div className="account-sync">
            <Action onClick={() => setLocal(false)}>
              Open account progress
            </Action>
          </div>
        )}
        <App timerStore={guest} accountHeader={<AccountEntry />} />
      </>
    )
  }
  return (
    <CloudWorkspace
      client={client}
      userId={userId}
      guest={guest}
      onLocal={() => setLocal(true)}
    />
  )
}

export default function AccountWorkspace({ guest }: { guest: TimerStore }) {
  const { backend, state } = useAuth()
  if (state.status === "loading") {
    return (
      <main id="main-content" className="content-shell account-sync-loading">
        <p role="status">Restoring your session…</p>
      </main>
    )
  }
  return backend && state.status === "signed-in" && !state.recovery ? (
    <SignedInWorkspace
      key={state.user.id}
      guest={guest}
      client={backend.client}
      userId={state.user.id}
    />
  ) : (
    <App
      timerStore={guest}
      accountHeader={backend && <AccountEntry />}
      allowGuestInvite={state.status === "guest" && !!backend?.signupEnabled}
      authExpired={state.status === "guest" && state.expired}
    />
  )
}
