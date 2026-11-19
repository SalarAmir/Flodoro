import { useEffect, useState, useSyncExternalStore } from "react"
import { BookOpen, Focus, Settings2 } from "lucide-react"
import { LazyMotion, MotionConfig, domAnimation } from "motion/react"

import { Collection } from "@/components/flodoro/collection"
import { Lobby } from "@/components/flodoro/lobby"
import {
  Action,
  LanternMark,
  Screen,
  useMotionPreference,
} from "@/components/flodoro/primitives"
import {
  keepsakes,
  missions,
  sampleProfile,
  scenes,
  type Keepsake,
  type Mission,
  type Scene,
} from "@/components/flodoro/preview"
import { FocusSession, SessionResult } from "@/components/flodoro/session"
import { createBrowserTimerStore, TIMER_STORAGE_KEY } from "@/lib/timer-store"
import { workRange, type BreakMinutes, type PauseMode } from "@/lib/timer"
import { useTheme } from "@/components/theme-provider"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"

const motionKey = "flodoro:reduce-motion"
const themeOptions = ["system", "light", "dark"] as const

type BrowseView = "lobby" | "collection"

function readMotionPreference() {
  try {
    return localStorage.getItem(motionKey) === "true"
  } catch {
    return false
  }
}

function Preferences({
  reduceMotion,
  setReduceMotion,
}: {
  reduceMotion: boolean
  setReduceMotion: (value: boolean) => void
}) {
  const { theme, setTheme } = useTheme()

  return (
    <DialogContent className="fd-dialog">
      <DialogHeader>
        <DialogTitle>Preferences</DialogTitle>
        <DialogDescription>
          Adjust the appearance and motion of your space.
        </DialogDescription>
      </DialogHeader>
      <div className="preference-stack">
        <fieldset>
          <legend>Appearance</legend>
          <div className="theme-options">
            {themeOptions.map((option) => (
              <label
                key={option}
                data-selected={theme === option}
                className="capitalize"
              >
                <input
                  type="radio"
                  name="theme"
                  value={option}
                  checked={theme === option}
                  onChange={() => setTheme(option)}
                />
                {option}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="motion-option">
          <div>
            <label id="reduce-motion-label" htmlFor="reduce-motion">
              Reduce motion
            </label>
            <p id="motion-hint">
              Your system’s reduced-motion setting also applies.
            </p>
          </div>
          <Switch
            id="reduce-motion"
            aria-labelledby="reduce-motion-label"
            checked={reduceMotion}
            onCheckedChange={setReduceMotion}
            aria-describedby="motion-hint"
          />
        </div>
      </div>
    </DialogContent>
  )
}

export function App() {
  const [timerStore] = useState(createBrowserTimerStore)
  const { data, persistence } = useSyncExternalStore(
    timerStore.subscribe,
    timerStore.getSnapshot
  )
  const { timer, preferences: timerPreferences } = data
  const [browseView, setBrowseView] = useState<BrowseView>("lobby")
  const [hasNavigated, setHasNavigated] = useState(false)
  const [preferences, setPreferences] = useState(false)
  const [explicitReduction, setExplicitReduction] =
    useState(readMotionPreference)
  const reduceMotion = useMotionPreference(explicitReduction)

  const [task, setTask] = useState("")
  const [pendingMode, setPendingMode] = useState<{ mode: PauseMode } | null>(
    null
  )
  const displayedMode = pendingMode?.mode ?? timerPreferences.mode
  const [mission, setMission] = useState<Mission>(missions[0])
  const [scene, setScene] = useState<Scene>(scenes[0])
  const [equipped, setEquipped] = useState<Keepsake["id"] | null>(null)

  const active =
    timer.status === "running" || timer.status === "paused" ? timer : null
  const result = timer.status === "completed" ? timer : null
  const view = active ? "focus" : result ? "result" : browseView
  const restoreFocus = hasNavigated || !!active || !!result
  const equippedItem = keepsakes.find((item) => item.id === equipped)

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

  function navigate(next: BrowseView) {
    setHasNavigated(true)
    setBrowseView(next)
  }

  function setReduceMotion(value: boolean) {
    setExplicitReduction(value)
    try {
      localStorage.setItem(motionKey, String(value))
    } catch {
      // Preference still applies in this tab if storage is unavailable.
    }
  }

  function startFocus() {
    if (timer.status !== "ready") return
    setHasNavigated(true)
    void timerStore.dispatch({
      type: "start-work",
      minutes: timer.minutes,
      mode: displayedMode,
      range: workRange(timerPreferences),
      details: {
        task: task.trim(),
        missionId: mission.id,
        sceneId: scene.id,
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

  function startBreak(minutes: BreakMinutes) {
    setHasNavigated(true)
    void timerStore.dispatch({
      type: "start-break",
      minutes,
      sceneId: result?.session.sceneId ?? scene.id,
      resultId: result?.session.id,
    })
  }

  function control(type: "pause" | "resume" | "reset" | "end") {
    if (active) void timerStore.dispatch({ type, sessionId: active.session.id })
  }

  function finish(prepareNext = false) {
    if (!result) return
    navigate("lobby")
    void timerStore.dispatch({
      type: "acknowledge",
      sessionId: result.session.id,
      prepareNext,
    })
  }

  return (
    <MotionConfig reducedMotion={reduceMotion ? "always" : "user"}>
      <LazyMotion features={domAnimation} strict>
        <div className="app-frame" data-reduce-motion={reduceMotion}>
          <a className="skip-link" href="#main-content">
            Skip to content
          </a>
          <Dialog open={preferences} onOpenChange={setPreferences}>
            <header className="app-header">
              <div className="header-inner">
                <Action
                  className="brand"
                  onClick={() => navigate("lobby")}
                  disabled={!!active || !!result}
                >
                  <span className="brand-symbol">
                    <LanternMark />
                  </span>
                  Flodoro
                </Action>
                <nav className="primary-nav" aria-label="Main navigation">
                  <Action
                    className="nav-tab"
                    onClick={() => navigate("lobby")}
                    aria-current={view === "collection" ? undefined : "page"}
                    disabled={!!active || !!result}
                  >
                    <Focus aria-hidden="true" /> Focus
                  </Action>
                  <Action
                    className="nav-tab"
                    onClick={() => navigate("collection")}
                    aria-current={view === "collection" ? "page" : undefined}
                    disabled={!!active || !!result}
                  >
                    <BookOpen aria-hidden="true" /> Collection
                  </Action>
                </nav>
                <DialogTrigger
                  render={
                    <Action
                      className="icon-action header-preferences"
                      aria-label="Preferences"
                    />
                  }
                >
                  <Settings2 aria-hidden="true" />
                </DialogTrigger>
              </div>
            </header>
            <Screen
              key={view}
              className={
                view === "focus"
                  ? "focus-shell"
                  : view === "result"
                    ? "result-shell"
                    : undefined
              }
              reduceMotion={reduceMotion}
              focusOnMount={restoreFocus}
            >
              {persistence && (
                <p className="timer-storage-notice" role="status">
                  Timer changes are temporary in this tab.
                  {persistence === "last-saved" &&
                    " Your last saved state may return after a reload."}
                </p>
              )}
              {view === "lobby" && (
                <Lobby
                  task={task}
                  setTask={setTask}
                  timerPreferences={{
                    ...timerPreferences,
                    mode: displayedMode,
                  }}
                  setMode={selectMode}
                  saveRange={(range) => {
                    void timerStore.dispatch({ type: "set-range", range })
                  }}
                  duration={timer.status === "ready" ? timer.minutes : null}
                  mission={mission}
                  scene={scene}
                  equipped={equippedItem}
                  profile={sampleProfile}
                  reveal={() => {
                    void timerStore.dispatch({ type: "prepare" })
                  }}
                  reroll={() => {
                    void timerStore.dispatch({ type: "reroll" })
                  }}
                  onChoose={(chosenMission, chosenScene) => {
                    setMission(chosenMission)
                    setScene(chosenScene)
                    void timerStore.dispatch({ type: "prepare" })
                  }}
                  start={startFocus}
                  takeBreak={startBreak}
                  reduceMotion={reduceMotion}
                />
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
                  reduceMotion={reduceMotion}
                />
              )}
              {result && (
                <SessionResult
                  session={result.session}
                  completed={result.outcome === "elapsed"}
                  done={() => finish()}
                  next={() => finish(true)}
                  takeBreak={startBreak}
                  reduceMotion={reduceMotion}
                />
              )}
              {view === "collection" && (
                <Collection
                  profile={sampleProfile}
                  equipped={equipped}
                  equip={setEquipped}
                  reduceMotion={reduceMotion}
                />
              )}
            </Screen>
            <Preferences
              reduceMotion={explicitReduction}
              setReduceMotion={setReduceMotion}
            />
          </Dialog>
        </div>
      </LazyMotion>
    </MotionConfig>
  )
}

export default App
