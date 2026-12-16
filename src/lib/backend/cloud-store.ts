import type { SupabaseClient } from "@supabase/supabase-js"
import {
  getInitialTimerSnapshot,
  type StoreAction,
  type TimerStore,
} from "../timer-store"
import { playCompletionAlert } from "../session-alerts"
import { browserAnalytics } from "../browser-beta"
import {
  cloudCommand,
  guestBaseline,
  historyFromCloud,
  object,
  projectCloudState,
  readCloudState,
  timestamp,
} from "./cloud-model"
import type { Database, Json } from "./database.types"

export type SyncStatus =
  "loading" | "saved" | "syncing" | "offline" | "pending" | "error"
type Command = { id: string; action: string; revision: number; payload: Json }
const prefix = "flodoro:account:v1:"

export function readLocal(key: string): unknown {
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? "null")
  } catch {
    return null
  }
}

export function writeLocal(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

function forgetLocal(key: string) {
  try {
    window.localStorage.removeItem(key)
  } catch {
    /* Scoped cache is optional. */
  }
}

export function clearAccountCache(userId: string) {
  const key = prefix + userId
  try {
    const storage = window.localStorage
    for (let index = storage.length - 1; index >= 0; index--) {
      const item = storage.key(index)
      if (item === key || item?.startsWith(key + ":")) forgetLocal(item)
    }
  } catch {
    // Account cache is optional.
  }
  forgetLocal(`flodoro:account:${userId}:import-later`)
}

const syncErrors: Record<string, string> = {
  stale_revision:
    "Your session changed on another device. Review it and try again.",
  invalid_transition: "That action is unavailable for the current session.",
  insufficient_balance: "Your saved rest balance has changed.",
  operation_expired:
    "That request expired while waiting for a connection. Try it again.",
  invalid_range: "Choose whole-minute bounds between 1 and 240.",
  account_has_progress:
    "This account already has progress. Your guest data is still here.",
  import_already_used: "This guest backup has already been imported.",
  invalid_import:
    "This guest backup could not be validated. The local copy is still here.",
}

export function createCloudTimerStore(
  client: SupabaseClient<Database>,
  userId: string,
  guest: TimerStore
) {
  const key = prefix + userId
  const outbox = key + ":operation:"
  const listeners = new Set<() => void>()
  const cached = object(readLocal(key))
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
  let state = readCloudState(cached.state, userId)
  let offset =
    typeof cached.offset === "number" && Number.isFinite(cached.offset)
      ? cached.offset
      : 0
  let status: SyncStatus = state ? "syncing" : "loading"
  let message = ""
  let connection: AbortController | null = null
  let inFlight: Promise<void> | null = null
  let memoryOperations: Command[] = []
  let localTask: { id: string; text: string } | null = null
  let retryAfter = 0
  let failures = 0
  let older: ReturnType<typeof historyFromCloud> = []
  let cursor: { endedAt: string; id: string } | null = null
  let moreHistory = true
  let loadingHistory = false
  let historyError = ""

  function timerSnapshot() {
    const savedTask = object(readLocal(key + ":task"))
    const task = localTask ?? savedTask
    return state
      ? projectCloudState(
          state,
          guest.getSnapshot().settings,
          offset,
          task.id === state.id && typeof task.text === "string" ? task.text : ""
        )
      : {
          ...getInitialTimerSnapshot(),
          generation: userId,
          settings: guest.getSnapshot().settings,
        }
  }
  let snapshot = timerSnapshot()
  function metadata() {
    return {
      status,
      message,
      ready: !!state,
      importId:
        typeof state?.raw.importId === "string" ? state.raw.importId : null,
      hasProgress: state?.raw.hasProgress === true,
      days: object(state?.raw.days),
      older,
      moreHistory:
        moreHistory &&
        (!!cursor ||
          (state?.raw.history as unknown[] | undefined)?.length === 50),
      loadingHistory,
      historyError,
    }
  }
  let sync = metadata()
  function notify(updateTimer = false) {
    if (updateTimer) snapshot = timerSnapshot()
    sync = metadata()
    for (const listener of listeners) listener()
  }

  function nextOperation() {
    if (memoryOperations.length) return memoryOperations[0]
    try {
      const storage = window.localStorage
      for (let i = 0; i < storage.length; i++) {
        const name = storage.key(i)
        if (!name?.startsWith(outbox)) continue
        const item = object(readLocal(name))
        if (
          typeof item.id === "string" &&
          outbox + item.id === name &&
          typeof item.action === "string" &&
          typeof item.revision === "number" &&
          Number.isSafeInteger(item.revision)
        )
          return item as Command
      }
    } catch {
      /* A suspended page can still retry in memory. */
    }
    return undefined
  }

  function remove(command: Command) {
    forgetLocal(outbox + command.id)
    memoryOperations = memoryOperations.filter((item) => item.id !== command.id)
  }

  function publishReply(value: unknown, sent: number) {
    const raw = object(value)
    if (state && raw.userId === userId && raw.unchanged === true) {
      const serverNow = timestamp(raw.serverNow)
      if (!Number.isFinite(serverNow)) return false
      const nextOffset = serverNow - (sent + Date.now()) / 2
      const changed = Math.abs(nextOffset - offset) > 250
      if (changed) offset = nextOffset
      const statusChanged = status !== "saved" || !!message
      status = "saved"
      message = ""
      if (changed || statusChanged) notify(changed)
      return true
    }
    const next = readCloudState(value, userId)
    if (!next) return false
    if (!state || next.revision >= state.revision) {
      offset = next.serverNow - (sent + Date.now()) / 2
      const previous = snapshot.data.timer
      const saved = readCloudState(object(readLocal(key)).state, userId)
      state = next
      if (!saved || next.revision > saved.revision)
        writeLocal(key, { state: value, offset })
      snapshot = timerSnapshot()
      const timer = snapshot.data.timer
      if (
        previous.status === "running" &&
        timer.status === "completed" &&
        previous.session.id === timer.session.id &&
        timer.outcome === "elapsed"
      ) {
        playCompletionAlert(timer.session, snapshot.settings)
      }
    }
    status = typeof next.raw.error === "string" ? "error" : "saved"
    message =
      typeof next.raw.error === "string"
        ? (syncErrors[next.raw.error] ??
          "That change could not be saved. Try again.")
        : ""
    notify()
    return true
  }

  function failed() {
    const timer = snapshot.data.timer
    status =
      timer.status === "running" && timer.deadline <= Date.now()
        ? "pending"
        : navigator.onLine === false
          ? "offline"
          : "error"
    message = "A connection is needed to confirm account changes."
    retryAfter =
      Date.now() + Math.min(60000, 4000 * 2 ** Math.min(failures++, 4))
    notify()
  }

  function refresh(): Promise<void> {
    if (inFlight) return inFlight
    const ownerConnection = connection
    if (!ownerConnection || ownerConnection.signal.aborted)
      return Promise.resolve()
    if (navigator.onLine === false) {
      failed()
      return Promise.resolve()
    }
    const command = nextOperation()
    if (command || status !== "saved") {
      status = "syncing"
      notify()
    }
    const started = Date.now()
    const timeout = new AbortController()
    const timerId = window.setTimeout(() => timeout.abort(), 10000)
    const signal = AbortSignal.any([ownerConnection.signal, timeout.signal])
    const request = (async () => {
      try {
        const {
          data,
          error,
          status: http,
        } = await client
          .rpc("cloud_session", {
            p_user: userId,
            p_timezone: timezone,
            ...(!command &&
              state &&
              new Date(state.serverNow).toDateString() ===
                new Date(started + offset).toDateString() && {
                p_known_revision: state.revision,
              }),
            ...(command && {
              p_action: command.action,
              p_operation: command.id,
              p_revision: command.revision,
              p_payload: command.payload,
            }),
          })
          .abortSignal(signal)
        if (ownerConnection.signal.aborted) return
        if (!error && publishReply(data, started)) {
          if (command) remove(command)
          retryAfter = 0
          failures = 0
          return
        }
        if (error?.code === "42501") {
          clearAccountCache(userId)
          state = null
          localTask = null
          older = []
          memoryOperations = []
          status = "error"
          message =
            "This account session is unavailable. Sign in again to continue."
          retryAfter = Date.now() + 60000
          notify(true)
          return
        }
        if (command && http === 400 && error?.code?.startsWith("22")) {
          remove(command)
          status = "error"
          message =
            command.action === "import-guest"
              ? syncErrors.invalid_import
              : "The server rejected that change."
          notify()
          return
        }
        failed()
      } catch {
        if (!ownerConnection.signal.aborted) failed()
      } finally {
        window.clearTimeout(timerId)
      }
    })().finally(() => {
      if (inFlight === request) inFlight = null
    })
    inFlight = request
    return request
  }

  async function loadOlderHistory() {
    const signal = connection?.signal
    if (!signal || loadingHistory || !moreHistory || !state) return
    const tail = object((state.raw.history as unknown[]).at(-1))
    const boundary =
      cursor ??
      (typeof tail.ended_at === "string" && typeof tail.id === "string"
        ? { endedAt: tail.ended_at, id: tail.id }
        : null)
    if (!boundary) return
    loadingHistory = true
    historyError = ""
    notify()
    try {
      const { data, error } = await client
        .rpc("account_history", {
          p_user: userId,
          p_before: boundary.endedAt,
          p_after_id: boundary.id,
          p_size: 20,
        })
        .abortSignal(AbortSignal.any([signal, AbortSignal.timeout(10000)]))
      if (signal.aborted) return
      const page = object(data)
      if (error || !Array.isArray(page.items)) throw error
      const last = object(page.items.at(-1))
      moreHistory =
        page.hasMore === true &&
        typeof last.ended_at === "string" &&
        typeof last.id === "string"
      if (typeof last.ended_at === "string" && typeof last.id === "string")
        cursor = { endedAt: last.ended_at, id: last.id }
      older = [...older, ...historyFromCloud(page.items)]
    } catch {
      if (!signal.aborted)
        historyError = "Couldn’t load older sessions. Try again."
    } finally {
      loadingHistory = false
      if (!signal.aborted) notify()
    }
  }

  async function send(action: string, payload: Json) {
    const revision = state?.revision
    if (revision === undefined || !connection) return
    if (inFlight) await inFlight
    if (!state || !connection || connection.signal.aborted) return
    if (navigator.onLine === false) {
      failed()
      return
    }
    if (nextOperation()) {
      await refresh()
      return
    }
    const expires =
      action === "import-guest"
        ? payload
        : ({
            ...object(payload),
            notAfter: Math.round(Date.now() + offset + 30000),
          } as Json)
    const command = {
      id: crypto.randomUUID(),
      action,
      payload: expires,
      revision,
    }
    if (!writeLocal(outbox + command.id, command))
      memoryOperations.push(command)
    await refresh()
  }

  async function dispatch(action: StoreAction) {
    if (action.type === "sync" || action.type === "visit") return refresh()
    if (action.type === "settings") {
      const { preferredSceneId, ...device } = action.changes
      if (Object.keys(device).length) {
        await guest.dispatch({ type: "settings", changes: device })
        if (device.analyticsConsent === "declined") browserAnalytics.withdraw()
        notify(true)
      }
      if (preferredSceneId === undefined) return
    }
    const command = cloudCommand(action, state?.id ?? null)
    if (!command) return
    if (action.type === "start-work" && state?.id) {
      localTask = { id: state.id, text: action.details.task }
      writeLocal(key + ":task", localTask)
    }
    await send(command.action, command.payload)
  }

  function connect() {
    connection = new AbortController()
    const owner = connection
    const syncVisible = () => {
      if (document.visibilityState === "visible" && Date.now() >= retryAfter)
        void refresh()
    }
    const online = () => {
      retryAfter = 0
      void refresh()
    }
    const storageChanged = (event: StorageEvent) => {
      if (event.key !== key) return
      const incoming = readCloudState(object(readLocal(key)).state, userId)
      if (incoming && incoming.revision > (state?.revision ?? -1)) syncVisible()
    }
    const unsubscribe = guest.subscribe(() => notify(true))
    window.addEventListener("online", online)
    window.addEventListener("offline", failed)
    window.addEventListener("storage", storageChanged)
    document.addEventListener("visibilitychange", syncVisible)
    const poll = window.setInterval(syncVisible, 12000)
    void refresh()
    return () => {
      owner.abort()
      if (connection === owner) {
        connection = null
        inFlight = null
      }
      window.removeEventListener("online", online)
      window.removeEventListener("offline", failed)
      window.removeEventListener("storage", storageChanged)
      document.removeEventListener("visibilitychange", syncVisible)
      window.clearInterval(poll)
      unsubscribe()
    }
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    getSnapshot: () => snapshot,
    getSync: () => sync,
    loadOlderHistory,
    connect,
    dispatch,
    refresh,
    async importGuest() {
      await guest.refresh()
      const currentGuest = guest.getSnapshot()
      if ("session" in currentGuest.data.timer) {
        status = "error"
        message = "Finish your open guest session before importing."
        notify()
        return
      }
      const storageKey = "flodoro:guest-import:v1"
      const reserve = () => {
        const saved = readLocal(storageKey)
        const id = typeof saved === "string" ? saved : crypto.randomUUID()
        return writeLocal(storageKey, id) ? id : null
      }
      const id = navigator.locks
        ? await navigator.locks.request(storageKey, reserve)
        : reserve()
      if (!id) {
        status = "error"
        message = "Enable browser storage before importing guest progress."
        notify()
        return
      }
      const baseline = guestBaseline(currentGuest, id)
      if (baseline) await send("import-guest", baseline)
    },
  }
}
