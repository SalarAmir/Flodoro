import {
  lazy,
  Suspense,
  useEffect,
  useEffectEvent,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react"
import { BookOpen, Focus, Settings2 } from "lucide-react"
import { LazyMotion, MotionConfig, domAnimation } from "motion/react"

import { BetaFooter } from "@/components/flodoro/beta-footer"
import { useAmbientPlayback } from "@/components/flodoro/ambient-playback"
import { BreakChoices } from "@/components/flodoro/break-choices"
import { GuestProgressInvite } from "@/components/flodoro/guest-progress-invite"
import { LobbyDetails } from "@/components/flodoro/landing-details"
import { Lobby } from "@/components/flodoro/lobby"
import { RestProgress } from "@/components/flodoro/rest-progress"
import { useApplyTheme } from "@/components/theme-provider"
import {
  Action,
  LanternMark,
  Screen,
  useMotionPreference,
} from "@/components/flodoro/primitives"
import { FocusSession, SessionResult } from "@/components/flodoro/session"
import {
  closedReveal,
  discover,
  missionForScene,
  revealReducer,
  sceneFor,
  type Discovery,
  type Scene,
} from "@/lib/novelty"
import { ambientTrack } from "@/lib/ambient"
import { durationRevealMs, readyDurationKey } from "@/lib/duration-reveal"
import { retreat } from "@/lib/environments"
import { TIMER_STORAGE_KEY, type TimerStore } from "@/lib/timer-store"
import { ONBOARDING_STORAGE_KEY } from "@/lib/focus-style"
import { firstMissionRequested } from "@/lib/routes"
import type { FocusHistoryEntry } from "@/lib/history"
import { workProperties } from "@/lib/analytics"
import {
  analyticsConsentScope,
  betaConfig,
  browserAnalytics,
} from "@/lib/browser-beta"
import { keepsakeFor, totalXp } from "@/lib/rewards"
import { workRange, type DurationRange, type PauseMode } from "@/lib/timer"
import { analyticsConsentFor, type Settings } from "@/lib/settings"
import { primeCompletionSound } from "@/lib/session-alerts"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

const Preferences = lazy(() => import("@/components/flodoro/preferences"))
const Collection = lazy(() => import("@/components/flodoro/collection"))

type BrowseView = "lobby" | "collection"

type AccountProgress = {
  notice: ReactNode
  lobby: ReactNode
  saveLabel: string
  days: Record<string, unknown>
  older: readonly FocusHistoryEntry[]
  moreHistory: boolean
  loadingHistory: boolean
  historyError: string
  loadOlder: () => void
}

export function App({
  timerStore,
  account,
  allowGuestInvite = false,
  authExpired = false,
  accountHeader,
}: {
  timerStore: TimerStore
  account?: AccountProgress
  allowGuestInvite?: boolean
  authExpired?: boolean
  accountHeader?: ReactNode
}) {
  const snapshot = useSyncExternalStore(
    timerStore.subscribe,
    timerStore.getSnapshot
  )
  useEffect(() => {
    function refresh() {
      void timerStore.refresh()
    }
    function storageChanged(event: StorageEvent) {
      if (event.key === TIMER_STORAGE_KEY || event.key === null) refresh()
    }
    refresh()
    window.addEventListener("storage", storageChanged)
    window.addEventListener("pageshow", refresh)
    window.addEventListener("focus", refresh)
    document.addEventListener("visibilitychange", refresh)
    return () => {
      window.removeEventListener("storage", storageChanged)
      window.removeEventListener("pageshow", refresh)
      window.removeEventListener("focus", refresh)
      document.removeEventListener("visibilitychange", refresh)
    }
  }, [timerStore])
  return (
    <Flodoro
      key={snapshot.generation}
      timerStore={timerStore}
      snapshot={snapshot}
      account={account}
      allowGuestInvite={allowGuestInvite}
      authExpired={authExpired}
      accountHeader={accountHeader}
    />
  )
}

function Flodoro({
  timerStore,
  snapshot,
  account,
  allowGuestInvite,
  authExpired,
  accountHeader,
}: {
  timerStore: TimerStore
  snapshot: ReturnType<TimerStore["getSnapshot"]>
  account?: AccountProgress
  allowGuestInvite: boolean
  authExpired: boolean
  accountHeader?: ReactNode
}) {
  const {
    data,
    persistence,
    lastStarted,
    progression,
    rest,
    restCredits,
    receipt,
    history,
    settings,
  } = snapshot
  const [pendingSettings, setPendingSettings] = useState<Partial<Settings>[]>(
    []
  )
  const discoveryPreferences = Object.assign({}, settings, ...pendingSettings)
  const analyticsConsent = analyticsConsentFor(
    discoveryPreferences,
    analyticsConsentScope
  )
  useEffect(() => {
    void timerStore.dispatch({ type: "visit" })
  }, [timerStore])
  const { timer, preferences: timerPreferences } = data
  const [browseView, setBrowseView] = useState<BrowseView>("lobby")
  const [hasNavigated, setHasNavigated] = useState(false)
  const [preferences, setPreferences] = useState(false)
  const reduceMotion = useMotionPreference(discoveryPreferences.motion)
  const [reveal, updateReveal] = useReducer(revealReducer, closedReveal)
  const [preparing, setPreparing] = useState(false)
  const preparingRef = useRef(false)
  const revealVersion = useRef(0)

  const [task, setTask] = useState("")
  const [pendingMode, setPendingMode] = useState<{ mode: PauseMode } | null>(
    null
  )
  const displayedMode = pendingMode?.mode ?? timerPreferences.mode

  const canAnimate =
    discoveryPreferences.animateReveal &&
    !discoveryPreferences.quietMode &&
    !reduceMotion
  const idleScene = sceneFor(
    discoveryPreferences.preferredSceneId ?? lastStarted?.sceneId ?? null
  )
  const draftScene =
    timer.status === "ready" && timer.discovery
      ? sceneFor(timer.discovery.sceneId)
      : idleScene
  const draft =
    timer.status === "ready"
      ? {
          mission: missionForScene(
            timer.discovery?.missionId ?? lastStarted?.missionId,
            draftScene
          ),
          scene: draftScene,
        }
      : null
  const opening =
    reveal.phase === "opening" &&
    reveal.key === readyDurationKey(data) &&
    browseView === "lobby" &&
    canAnimate
  const openingMission = opening && reveal.kind === "mission"
  const active =
    timer.status === "running" || timer.status === "paused" ? timer : null
  const result = timer.status === "completed" ? timer : null
  const view = active ? "focus" : result ? "result" : browseView
  const saveLabel = account?.saveLabel ?? "Progress is saved on this device."
  const restoreFocus = hasNavigated || !!active || !!result
  const equippedItem = keepsakeFor(progression.equippedId)
  const ambient = discoveryPreferences.ambient
  const activeScene = active ? sceneFor(active.session.sceneId) : null
  const shellScene =
    activeScene ?? (result ? sceneFor(result.session.sceneId) : draftScene)
  useApplyTheme(discoveryPreferences.theme, shellScene, reduceMotion)
  const track = activeScene
    ? ambientTrack(ambient, activeScene, discoveryPreferences.quietMode)
    : null
  const playback = useAmbientPlayback(
    active?.status === "running" ? track : null,
    ambient.muted ? 0 : ambient.volume
  )

  useEffect(() => {
    if (reveal.phase !== "opening") return
    const timeout = window.setTimeout(
      () => updateReveal({ type: "settle" }),
      opening ? durationRevealMs : 0
    )
    return () => window.clearTimeout(timeout)
  }, [reveal, opening])

  function cancelReveal() {
    revealVersion.current += 1
    updateReveal({ type: "close" })
  }

  function navigate(next: BrowseView) {
    cancelReveal()
    setHasNavigated(true)
    setBrowseView(next)
  }

  function updateDiscoveryPreferences(changes: Partial<Settings>) {
    if (timerStore.getSnapshot().generation !== snapshot.generation) return
    if (changes.analyticsConsent === "granted") {
      if (!analyticsConsentScope) return
      changes = { ...changes, analyticsConsentScope }
    }
    if (changes.analyticsConsent === "declined") browserAnalytics.withdraw()
    if (changes.sound)
      primeCompletionSound({ ...discoveryPreferences, ...changes })
    if (
      changes.ambient &&
      activeScene &&
      !changes.ambient.muted &&
      changes.ambient.volume &&
      ambientTrack(changes.ambient, activeScene, discoveryPreferences.quietMode)
    )
      playback.arm()
    setPendingSettings((current) => [...current, changes])
    void timerStore.dispatch({ type: "settings", changes }).finally(() => {
      setPendingSettings((current) =>
        current.filter((item) => item !== changes)
      )
    })
  }

  function saveRange(range: DurationRange | null) {
    cancelReveal()
    void timerStore.dispatch({ type: "set-range", range })
  }

  async function prepareDiscovery(
    selection?: Discovery,
    fromResultId?: string
  ) {
    if (preparingRef.current || opening) return
    preparingRef.current = true
    const version = revealVersion.current
    setPreparing(true)
    try {
      const previous = timerStore.getSnapshot()
      const { directChoice, preferredSceneId } = discoveryPreferences
      const { lastStarted } = previous
      const preferredScene = sceneFor(
        preferredSceneId ?? lastStarted?.sceneId ?? null
      )
      const picked =
        selection ??
        (directChoice
          ? {
              mission: missionForScene(lastStarted?.missionId, preferredScene),
              scene: preferredScene,
            }
          : discover({
              lastStarted,
              preferredSceneId,
              recentMissions: previous.recentMissions,
              random: Math.random,
            }))
      const discovery = {
        missionId: picked.mission.id,
        sceneId: picked.scene.id,
      }
      await timerStore.dispatch(
        fromResultId
          ? {
              type: "acknowledge",
              sessionId: fromResultId,
              prepareNext: true,
              discovery,
            }
          : { type: "prepare", discovery, replaceDiscovery: !!selection }
      )
      const latest = timerStore.getSnapshot()
      if (
        latest.generation !== previous.generation ||
        latest.data.timer.status !== "ready"
      )
        return
      const savedDiscovery = latest.data.timer.discovery ?? discovery
      const savedScene = sceneFor(savedDiscovery.sceneId)
      updateReveal({
        type: "show",
        discovery: {
          mission: missionForScene(savedDiscovery.missionId, savedScene),
          scene: savedScene,
        },
        kind: "mission",
        key:
          version === revealVersion.current &&
          canAnimate &&
          !directChoice &&
          !selection
            ? (readyDurationKey(latest.data) ?? undefined)
            : undefined,
      })
      if (previous.data.timer.status !== "ready" && !latest.persistence) {
        browserAnalytics.capture(
          "mission_revealed",
          workProperties(
            latest.data,
            latest.data.timer.minutes,
            savedDiscovery,
            pendingMode?.mode ?? latest.data.preferences.mode
          )
        )
      }
    } finally {
      preparingRef.current = false
      setPreparing(false)
    }
  }

  async function reroll() {
    if (preparingRef.current || opening || !draft) return
    preparingRef.current = true
    const version = revealVersion.current
    setPreparing(true)
    try {
      await timerStore.dispatch({ type: "reroll" })
      const { data: latest, generation } = timerStore.getSnapshot()
      if (
        version !== revealVersion.current ||
        generation !== snapshot.generation ||
        latest.timer.status !== "ready"
      )
        return
      const scene = sceneFor(latest.timer.discovery?.sceneId ?? draft.scene.id)
      updateReveal({
        type: "show",
        kind: "reroll",
        discovery: {
          scene,
          mission: missionForScene(
            latest.timer.discovery?.missionId ?? draft.mission.id,
            scene
          ),
        },
        key: canAnimate ? (readyDurationKey(latest) ?? undefined) : undefined,
      })
    } finally {
      preparingRef.current = false
      setPreparing(false)
    }
  }

  function replayReveal() {
    if (preparingRef.current || opening || !draft || !canAnimate) return
    const key = readyDurationKey(data)
    if (key)
      updateReveal({ type: "show", kind: "mission", discovery: draft, key })
  }

  function startFocus() {
    if (timer.status !== "ready" || !draft || opening || preparingRef.current)
      return
    primeCompletionSound(discoveryPreferences)
    primeAmbience(draft.scene)
    setHasNavigated(true)
    void timerStore.dispatch({
      type: "start-work",
      minutes: timer.minutes,
      mode: displayedMode,
      range: workRange(timerPreferences),
      details: {
        task: task.trim(),
        missionId: draft.mission.id,
        sceneId: draft.scene.id,
        keepsakeId: equippedItem?.id,
      },
    })
  }

  function selectMode(mode: PauseMode) {
    const choice = { mode }
    setPendingMode(choice)
    void timerStore.dispatch({ type: "set-mode", mode }).finally(() => {
      setPendingMode((current) => (current === choice ? null : current))
    })
  }

  function startBreak(minutes: number, redemptions: number) {
    primeCompletionSound(discoveryPreferences)
    const sceneId = result?.session.sceneId ?? draft?.scene.id ?? idleScene.id
    primeAmbience(sceneFor(sceneId))
    setHasNavigated(true)
    void timerStore.dispatch({
      type: "start-break",
      minutes,
      redemptions,
      sceneId,
      resultId: result?.session.id,
    })
  }

  function primeAmbience(scene: Scene) {
    if (
      ambient.volume &&
      !ambient.muted &&
      ambientTrack(ambient, scene, discoveryPreferences.quietMode)
    )
      playback.arm()
  }

  function startRest() {
    primeCompletionSound(discoveryPreferences)
    primeAmbience(retreat)
    setHasNavigated(true)
    void timerStore.dispatch({
      type: "start-rest",
      resultId: result?.session.id,
      redemptions: rest.redemptions,
    })
  }

  function control(type: "pause" | "resume" | "reset" | "end") {
    if (type === "resume") {
      primeCompletionSound(discoveryPreferences)
      if (activeScene) primeAmbience(activeScene)
    }
    if (active) void timerStore.dispatch({ type, sessionId: active.session.id })
  }

  function finish(prepareNext = false) {
    if (!result) return
    navigate("lobby")
    if (prepareNext) void prepareDiscovery(undefined, result.session.id)
    else
      void timerStore.dispatch({
        type: "acknowledge",
        sessionId: result.session.id,
      })
  }

  const prepareFirstMission = useEffectEvent(() => {
    if (timerStore.getSnapshot().data.timer.status === "idle") {
      void prepareDiscovery()
    }
  })

  useEffect(() => {
    if (firstMissionRequested(window.location.search)) prepareFirstMission()
  }, [])

  return (
    <MotionConfig reducedMotion={reduceMotion ? "always" : "never"}>
      <LazyMotion features={domAnimation} strict>
        <div
          className="app-frame"
          data-reduce-motion={reduceMotion}
          data-motion={discoveryPreferences.motion}
        >
          <a className="skip-link" href="#main-content">
            Skip to content
          </a>
          <Dialog open={preferences} onOpenChange={setPreferences}>
            <header className="app-header">
              <div className="header-inner">
                <Action
                  className="brand"
                  aria-label="Flodoro"
                  onClick={() => navigate("lobby")}
                  disabled={!!active || !!result}
                >
                  <span className="brand-symbol">
                    <LanternMark />
                  </span>
                  <span className="header-brand-label">Flodoro</span>
                </Action>
                <nav className="primary-nav" aria-label="Main navigation">
                  <Action
                    className="nav-tab"
                    onClick={() => navigate("lobby")}
                    aria-current={view === "collection" ? undefined : "page"}
                    disabled={!!active || !!result}
                  >
                    <Focus aria-hidden="true" /> <span>Focus</span>
                  </Action>
                  <Action
                    className="nav-tab"
                    onClick={() => navigate("collection")}
                    aria-current={view === "collection" ? "page" : undefined}
                    disabled={!!active || !!result}
                  >
                    <BookOpen aria-hidden="true" /> <span>Progress</span>
                  </Action>
                </nav>
                <div className="header-controls">
                  <DialogTrigger
                    render={
                      <Action
                        className="header-preferences"
                        aria-label="Preferences"
                      />
                    }
                  >
                    <Settings2 aria-hidden="true" />
                    <span className="header-control-label">Preferences</span>
                  </DialogTrigger>
                  {!active && !result && accountHeader}
                </div>
              </div>
            </header>
            <Suspense
              fallback={
                <main id="main-content" className="content-shell" tabIndex={-1}>
                  <p role="status">Opening collection…</p>
                </main>
              }
            >
              <Screen
                key={view}
                className={
                  view === "focus"
                    ? "focus-shell"
                    : view === "result"
                      ? "result-shell"
                      : view === "lobby"
                        ? "lobby-shell"
                        : undefined
                }
                reduceMotion={reduceMotion || !!result}
                focusOnMount={restoreFocus}
              >
                {!active && account?.notice}
                {authExpired && !active && !result && (
                  <p className="timer-storage-notice" role="status">
                    Your account session ended. Sign in again to open your
                    synced progress.
                  </p>
                )}
                {persistence && (
                  <p className="timer-storage-notice" role="status">
                    Settings and progress changes are temporary in this tab.
                    {persistence === "last-saved" &&
                      " Your last saved state may return after a reload."}
                  </p>
                )}
                {view === "lobby" && (
                  <>
                    {account?.lobby}
                    <Lobby
                      task={task}
                      setTask={setTask}
                      timerPreferences={{
                        ...timerPreferences,
                        mode: displayedMode,
                      }}
                      setMode={selectMode}
                      saveRange={saveRange}
                      duration={timer.status === "ready" ? timer.minutes : null}
                      discovery={draft}
                      idleScene={idleScene}
                      defaultMission={missionForScene(
                        lastStarted?.missionId,
                        idleScene
                      )}
                      preparing={preparing}
                      opening={opening}
                      openingMission={openingMission}
                      directChoice={discoveryPreferences.directChoice}
                      animateReveal={canAnimate}
                      equipped={equippedItem}
                      xp={totalXp(progression)}
                      reveal={() => {
                        void prepareDiscovery()
                      }}
                      skipReveal={() => updateReveal({ type: "settle" })}
                      replayReveal={replayReveal}
                      reroll={() => void reroll()}
                      onChoose={(mission, scene) => {
                        updateDiscoveryPreferences({ directChoice: true })
                        void prepareDiscovery({ mission, scene })
                      }}
                      start={startFocus}
                      reduceMotion={reduceMotion}
                      saveLabel={saveLabel}
                    />
                    <div className="lobby-rest">
                      <BreakChoices
                        credits={restCredits}
                        preferred={discoveryPreferences.breakMinutes}
                        onChoose={persistence ? undefined : startBreak}
                      />
                      <RestProgress
                        balance={rest}
                        onRedeem={persistence ? undefined : startRest}
                      />
                    </div>
                    <LobbyDetails saveLabel={saveLabel} />
                  </>
                )}
                {active && (
                  <FocusSession
                    key={active.session.id}
                    timer={active}
                    onPause={() => control("pause")}
                    onResume={() => control("resume")}
                    onReset={() => control("reset")}
                    onEnd={() => control("end")}
                    onDeadline={timerStore.refresh}
                    quietMode={discoveryPreferences.quietMode}
                    ambience={
                      track && active.status === "running"
                        ? {
                            muted: ambient.muted,
                            armed: playback.armed,
                            unavailable: playback.unavailable,
                            onPress: () => {
                              if (ambient.muted)
                                updateDiscoveryPreferences({
                                  ambient: { ...ambient, muted: false },
                                })
                              else if (playback.armed)
                                updateDiscoveryPreferences({
                                  ambient: { ...ambient, muted: true },
                                })
                              else playback.arm()
                            },
                          }
                        : undefined
                    }
                    reduceMotion={
                      reduceMotion || discoveryPreferences.quietMode
                    }
                  />
                )}
                {result && (
                  <SessionResult
                    key={result.session.id}
                    session={result.session}
                    receipt={receipt}
                    rest={rest}
                    restCredits={restCredits}
                    onRest={persistence ? undefined : startRest}
                    preferredBreak={discoveryPreferences.breakMinutes}
                    completed={result.outcome === "elapsed"}
                    done={() => finish()}
                    next={() => finish(true)}
                    takeBreak={persistence ? undefined : startBreak}
                    reduceMotion={
                      reduceMotion || discoveryPreferences.quietMode
                    }
                  />
                )}
                {view === "collection" && (
                  <>
                    <Collection
                      profile={progression}
                      history={history}
                      credits={restCredits.balance}
                      rest={rest}
                      days={account?.days}
                      archive={account}
                      equip={(id) => {
                        void timerStore.dispatch({ type: "equip-keepsake", id })
                      }}
                      reduceMotion={reduceMotion}
                    />
                    {allowGuestInvite && progression.completedSessions > 0 && (
                      <GuestProgressInvite />
                    )}
                  </>
                )}
              </Screen>
            </Suspense>
            {!active && !result && (
              <BetaFooter
                consent={analyticsConsent}
                canSaveChoice={!persistence}
                setConsent={(analyticsConsent) =>
                  updateDiscoveryPreferences({ analyticsConsent })
                }
              />
            )}
            <DialogContent className="fd-dialog">
              <DialogHeader>
                <DialogTitle>Preferences</DialogTitle>
                <DialogDescription>
                  {account
                    ? saveLabel +
                      " Appearance, audio and privacy choices stay on this device."
                    : "Your settings and progress are saved on this device."}
                </DialogDescription>
              </DialogHeader>
              <Suspense fallback={<p role="status">Opening preferences…</p>}>
                <Preferences
                  settings={{ ...discoveryPreferences, analyticsConsent }}
                  updateSettings={updateDiscoveryPreferences}
                  timerPreferences={{
                    ...timerPreferences,
                    mode: displayedMode,
                  }}
                  timerLocked={!!active || !!result}
                  saveRange={saveRange}
                  setMode={selectMode}
                  analyticsAvailable={!!betaConfig.analytics && !persistence}
                  cloud={!!account}
                  clearData={() => {
                    browserAnalytics.withdraw()
                    try {
                      window.localStorage.removeItem(ONBOARDING_STORAGE_KEY)
                    } catch {
                      // The timer store handles its own storage fallback.
                    }
                    void timerStore.dispatch({ type: "clear-data" })
                  }}
                />
              </Suspense>
            </DialogContent>
          </Dialog>
        </div>
      </LazyMotion>
    </MotionConfig>
  )
}

export default App
