import { useEffect, useRef, useState, type ReactNode } from "react"
import {
  ArrowRight,
  Compass,
  Dice5,
  Fingerprint,
  Lock,
  NotebookPen,
  Pause,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react"
import { AnimatePresence } from "motion/react"
import * as m from "motion/react-m"

import {
  missionForScene,
  missionsForScene,
  scenes,
  type Discovery,
  type Mission,
  type Scene,
} from "@/lib/novelty"
import {
  MAX_FOCUS_RANGE_MINUTES,
  validateRange,
  workRange,
  type DurationRange,
  type PauseMode,
  type TimerPreferences,
} from "@/lib/timer"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Action,
  KeepsakeSeal,
  LanternMark,
  LevelBadge,
  PrimaryAction,
  SceneImage,
  sceneColors,
  timing,
} from "./primitives"
import type { Keepsake } from "@/lib/rewards"

type RangeFields = { min: string; max: string }

function MissionSeal({
  opening,
  animated,
}: {
  opening: boolean
  animated: boolean
}) {
  return (
    <m.div
      className="mission-cover"
      aria-hidden="true"
      initial={false}
      exit={{ opacity: 0 }}
      transition={{ duration: animated ? timing.screen : 0 }}
    >
      <m.div
        className="mission-envelope"
        initial={false}
        animate={
          opening
            ? { opacity: [1, 1, 0], scale: [1, 0.98, 1.05], y: [0, 1, -10] }
            : { opacity: 1, scale: 1, y: 0 }
        }
        transition={{ duration: opening ? timing.unseal : 0, ease: "easeOut" }}
      >
        <svg viewBox="0 0 180 110" focusable="false">
          <rect
            className="seal-paper"
            x="1"
            y="1"
            width="178"
            height="108"
            rx="16"
          />
          <path className="seal-fold" d="M3 99 73 39m104 60L107 39" />
          <m.path
            className="seal-flap"
            d="m2 17 80 57a13 13 0 0 0 16 0l80-57"
            style={{ transformBox: "fill-box", transformOrigin: "center top" }}
            initial={false}
            animate={
              opening
                ? { scaleY: [1, 1, 0.12], opacity: [1, 1, 0.4] }
                : { scaleY: 1, opacity: 1 }
            }
            transition={{
              duration: opening ? timing.reveal : 0,
              ease: "easeOut",
            }}
          />
        </svg>
        <m.span
          className="mission-wax"
          initial={false}
          animate={{ rotate: opening ? 14 : -8, scale: opening ? 0.9 : 1 }}
          transition={{
            duration: opening ? timing.reveal : 0,
            ease: "easeOut",
          }}
        >
          <Compass />
        </m.span>
      </m.div>
    </m.div>
  )
}

function DirectChoice({
  mission,
  scene,
  onChoose,
  children,
}: {
  mission: Mission
  scene: Scene
  onChoose: (mission: Mission, scene: Scene) => void
  children: ReactNode
}) {
  const [choice, setChoice] = useState({
    mission: missionForScene(mission.id, scene),
    scene,
  })
  const compatible = missionsForScene(choice.scene)

  return (
    <Dialog
      onOpenChange={(open) => {
        if (open)
          setChoice({ mission: missionForScene(mission.id, scene), scene })
      }}
    >
      <DialogTrigger render={<Action className="scene-secondary" />}>
        {children}
      </DialogTrigger>
      <DialogContent className="fd-dialog">
        <DialogHeader>
          <DialogTitle>Choose your mission</DialogTitle>
          <DialogDescription>
            Pick a mission and a place to focus. Your work duration is still a
            roll.
          </DialogDescription>
        </DialogHeader>
        <div className="preference-stack">
          <label htmlFor="scene-choice">Environment</label>
          <select
            id="scene-choice"
            value={choice.scene.id}
            onChange={(event) => {
              const selected = scenes.find(
                (item) => item.id === event.target.value
              )
              if (selected)
                setChoice({
                  mission: missionForScene(choice.mission.id, selected),
                  scene: selected,
                })
            }}
          >
            {scenes.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <label htmlFor="mission-choice">Mission</label>
          <select
            id="mission-choice"
            value={choice.mission.id}
            onChange={(event) => {
              const selected = compatible.find(
                (item) => item.id === event.target.value
              )
              if (selected) setChoice({ ...choice, mission: selected })
            }}
          >
            {compatible.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <DialogClose
            render={<Action primary />}
            onClick={() => onChoose(choice.mission, choice.scene)}
          >
            Use these choices
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function Lobby({
  task,
  setTask,
  timerPreferences,
  setMode,
  saveRange,
  duration,
  discovery,
  idleScene,
  defaultMission,
  preparing,
  opening,
  animateReveal,
  directChoice,
  equipped,
  xp,
  reveal,
  skipReveal,
  replayReveal,
  reroll,
  onChoose,
  start,
  reduceMotion,
}: {
  task: string
  setTask: (task: string) => void
  timerPreferences: TimerPreferences
  setMode: (mode: PauseMode) => void
  saveRange: (range: DurationRange | null) => void
  duration: number | null
  discovery: Discovery | null
  idleScene: Scene
  defaultMission: Mission
  preparing: boolean
  opening: boolean
  animateReveal: boolean
  directChoice: boolean
  equipped: Keepsake | undefined
  xp: number
  reveal: () => void
  skipReveal: () => void
  replayReveal: () => void
  reroll: () => void
  onChoose: (mission: Mission, scene: Scene) => void
  start: () => void
  reduceMotion: boolean
}) {
  const { mode, customRange } = timerPreferences
  const shownRange = workRange(timerPreferences)
  const [range, setRange] = useState<RangeFields | null>(null)
  const revealed = discovery !== null && duration !== null && !opening
  const mission = discovery?.mission ?? defaultMission
  const scene = discovery?.scene ?? idleScene
  const caption = useRef<HTMLDivElement>(null)
  const timerPanel = useRef<HTMLElement>(null)
  const rangeTrigger = useRef<HTMLButtonElement>(null)
  const bounds = range && { min: Number(range.min), max: Number(range.max) }
  const validation = bounds && validateRange(bounds)
  const rangeError =
    validation && "error" in validation ? validation.error : null
  const rolledMinutes = revealed ? duration : null
  const rangeLabel =
    shownRange.min === shownRange.max
      ? String(shownRange.min)
      : shownRange.min + "–" + shownRange.max
  const timerHint = range
    ? "Save or cancel your custom range to continue."
    : opening
      ? "Opening your mission…"
      : rolledMinutes === null
        ? "Reveal your time before the clock starts."
        : shownRange.min === shownRange.max
          ? `${rolledMinutes} minutes. Your range has one possible duration.`
          : `${rolledMinutes} minutes rolled from your ${rangeLabel}-minute range.`

  function closeRange() {
    setRange(null)
    rangeTrigger.current?.focus()
  }

  function advanceFocus() {
    if (range || preparing) return
    if (revealed) start()
    else if (opening) skipReveal()
    else reveal()
  }

  useEffect(() => {
    if (window.location.hash === "#focus-timer") timerPanel.current?.focus()
  }, [])

  return (
    <>
      <div className="lobby-layout">
        <div className="lobby-journey">
          <div className="lobby-intro-copy">
            <h1 tabIndex={-1}>
              A little room to focus—
              <wbr />
              without the burnout.
            </h1>
            <p className="lobby-lede">
              Ditch rigid timers. Start a randomized focus session, settle into
              an illustrated world, and earn rewards for every completed minute.
            </p>
          </div>
          <section
            className="mission-card"
            aria-label="Focus mission"
            data-environment={scene.id}
            style={sceneColors(scene)}
          >
            <div className="mission-art">
              <AnimatePresence initial={false}>
                <m.div
                  className="scene-frame"
                  key={scene.id}
                  initial={animateReveal ? { opacity: 0 } : false}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: animateReveal ? timing.reveal : 0 }}
                >
                  <SceneImage
                    scene={scene}
                    sizes="(max-width: 54rem) calc(100vw - 2rem), 760px"
                  />
                </m.div>
              </AnimatePresence>
              <AnimatePresence initial={false}>
                {!revealed && (
                  <MissionSeal
                    key="seal"
                    opening={opening}
                    animated={animateReveal}
                  />
                )}
              </AnimatePresence>
              {revealed && (
                <span className="scene-tag">
                  <Compass aria-hidden="true" /> {scene.name}
                </span>
              )}
              {equipped && (
                <span
                  className="equipped-scene"
                  aria-label={equipped.name + " equipped"}
                >
                  <KeepsakeSeal keepsake={equipped} />
                </span>
              )}
            </div>
            <div className="mission-caption">
              <span className="mission-symbol">
                {revealed ? <LanternMark /> : <Sparkles aria-hidden="true" />}
              </span>
              <div
                className="mission-caption-copy"
                aria-live="polite"
                aria-busy={preparing || opening}
                tabIndex={-1}
                ref={caption}
              >
                <m.div
                  key={revealed ? mission.id : "mystery"}
                  initial={animateReveal ? { opacity: 0, y: 5 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: animateReveal ? timing.reveal : 0,
                    ease: "easeOut",
                  }}
                >
                  <h2>
                    {revealed
                      ? mission.name
                      : opening
                        ? "Opening your mission"
                        : directChoice
                          ? "Set out at your pace"
                          : "Mystery mission"}
                  </h2>
                  <p>
                    {revealed
                      ? mission.description
                      : opening
                        ? "Unsealing your card…"
                        : directChoice
                          ? "Choose a mission and roll your focus time."
                          : "Unseal a mission and its focus time."}
                  </p>
                  {revealed && (
                    <span className="sr-only">
                      {scene.name}, {duration} minutes.
                    </span>
                  )}
                </m.div>
              </div>
              <div className="mission-actions">
                {!revealed && !opening && (
                  <Action
                    className="scene-secondary"
                    onClick={() => {
                      reveal()
                      caption.current?.focus()
                    }}
                    disabled={range !== null || preparing}
                  >
                    <Sparkles aria-hidden="true" />{" "}
                    {directChoice ? "Prepare focus" : "Reveal mission"}
                  </Action>
                )}
                {opening ? (
                  <Action
                    className="scene-secondary"
                    onClick={() => {
                      skipReveal()
                      caption.current?.focus()
                    }}
                  >
                    Skip animation
                  </Action>
                ) : (
                  <>
                    <DirectChoice
                      mission={mission}
                      scene={scene}
                      onChoose={onChoose}
                    >
                      Choose directly
                    </DirectChoice>
                    {revealed && animateReveal && (
                      <Action
                        className="scene-secondary"
                        onClick={() => {
                          replayReveal()
                          caption.current?.focus()
                        }}
                      >
                        <RotateCcw aria-hidden="true" /> Reveal again
                      </Action>
                    )}
                  </>
                )}
              </div>
            </div>
          </section>
        </div>
        <section
          id="focus-timer"
          ref={timerPanel}
          tabIndex={-1}
          className="setup-panel"
          aria-labelledby="setup-heading"
        >
          <div className="setup-heading">
            <h2 id="setup-heading">Set up your session</h2>
            <LevelBadge xp={xp} showProgress reduceMotion={reduceMotion} />
          </div>
          <div className="setup-fields">
            <div className="setup-group">
              <label className="field-label" htmlFor="task">
                <NotebookPen aria-hidden="true" /> Today’s task
              </label>
              <Input
                className="fd-input"
                id="task"
                placeholder="What are you working on?"
                value={task}
                maxLength={120}
                onChange={(event) => setTask(event.target.value)}
              />
            </div>
            <div className="setup-group">
              <div className="field-head">
                <span className="field-label">
                  <Dice5 aria-hidden="true" /> Duration range
                </span>
                <Action
                  ref={rangeTrigger}
                  className="inline-action"
                  onClick={() => {
                    if (range) closeRange()
                    else
                      setRange({
                        min: String(shownRange.min),
                        max: String(shownRange.max),
                      })
                  }}
                  aria-expanded={range !== null}
                  aria-controls="range-fields"
                >
                  <SlidersHorizontal aria-hidden="true" />{" "}
                  {customRange ? "Edit range" : "Custom range"}
                </Action>
              </div>
              <div id="range-fields" hidden={!range}>
                {range && (
                  <form
                    noValidate
                    onSubmit={(event) => {
                      event.preventDefault()
                      if (!bounds || rangeError) return
                      saveRange(bounds)
                      closeRange()
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") closeRange()
                    }}
                  >
                    <div className="range-grid">
                      <label htmlFor="range-min">
                        Min (min)
                        <Input
                          className="fd-input"
                          id="range-min"
                          type="number"
                          min="1"
                          max={MAX_FOCUS_RANGE_MINUTES}
                          step="1"
                          value={range.min}
                          aria-invalid={!!rangeError}
                          aria-describedby="range-hint"
                          onChange={(event) =>
                            setRange({ ...range, min: event.target.value })
                          }
                        />
                      </label>
                      <label htmlFor="range-max">
                        Max (min)
                        <Input
                          className="fd-input"
                          id="range-max"
                          type="number"
                          min="1"
                          max={MAX_FOCUS_RANGE_MINUTES}
                          step="1"
                          value={range.max}
                          aria-invalid={!!rangeError}
                          aria-describedby="range-hint"
                          onChange={(event) =>
                            setRange({ ...range, max: event.target.value })
                          }
                        />
                      </label>
                    </div>
                    <p
                      className={rangeError ? "field-error" : "field-help"}
                      id="range-hint"
                      aria-live="polite"
                    >
                      {rangeError ??
                        `Use whole minutes from 1 to ${MAX_FOCUS_RANGE_MINUTES}. Equal bounds give one possible duration.`}
                    </p>
                    <div className="range-actions">
                      <Action primary type="submit" disabled={!!rangeError}>
                        Save range
                      </Action>
                      <Action className="inline-action" onClick={closeRange}>
                        Cancel
                      </Action>
                      {customRange && (
                        <Action
                          className="inline-action"
                          onClick={() => {
                            saveRange(null)
                            closeRange()
                          }}
                        >
                          Use default range
                        </Action>
                      )}
                    </div>
                  </form>
                )}
              </div>
            </div>
            <fieldset
              className="setup-group mode-group"
              aria-describedby="mode-help"
            >
              <legend className="field-label">
                <Fingerprint aria-hidden="true" /> Pause mode
              </legend>
              <div className="mode-options">
                <label data-selected={mode === "pausable"}>
                  <input
                    type="radio"
                    name="pause-mode"
                    value="pausable"
                    checked={mode === "pausable"}
                    onChange={() => setMode("pausable")}
                  />
                  <Pause aria-hidden="true" /> Pausable
                </label>
                <label data-selected={mode === "unpausable"}>
                  <input
                    type="radio"
                    name="pause-mode"
                    value="unpausable"
                    checked={mode === "unpausable"}
                    onChange={() => setMode("unpausable")}
                  />
                  <Lock aria-hidden="true" /> Unpausable
                </label>
              </div>
              <p className="field-help" id="mode-help">
                {mode === "pausable"
                  ? "Pause whenever you need to."
                  : "A little challenge. You can still end at any time."}
              </p>
            </fieldset>
          </div>
          <section
            className="lobby-timer"
            aria-labelledby="lobby-timer-heading"
          >
            <div className="lobby-clock-row">
              <div className="lobby-clock">
                <h2 className="field-label" id="lobby-timer-heading">
                  <Dice5 aria-hidden="true" /> Random duration
                </h2>
                <strong className="duration-value" id="lobby-duration">
                  {rolledMinutes ?? rangeLabel} <span>min</span>
                </strong>
              </div>
              {revealed && (
                <Action
                  className="reroll-button"
                  onClick={reroll}
                  disabled={range !== null || preparing}
                  aria-describedby="lobby-duration"
                >
                  <Shuffle aria-hidden="true" /> Reroll
                </Action>
              )}
            </div>
            <p className="lobby-timer-hint" id="lobby-timer-hint" role="status">
              {timerHint}
            </p>
            <PrimaryAction
              className="lobby-start"
              onClick={advanceFocus}
              disabled={range !== null}
              aria-disabled={preparing || range !== null}
              aria-describedby="lobby-timer-hint"
              reduceMotion={reduceMotion}
            >
              {revealed
                ? "Start focus"
                : opening
                  ? "Skip reveal animation"
                  : "Start Focusing Now"}{" "}
              <ArrowRight aria-hidden="true" />
            </PrimaryAction>
            <p className="lobby-save-note">
              <Lock aria-hidden="true" /> Progress saves automatically in your
              browser.
            </p>
          </section>
        </section>
      </div>
    </>
  )
}
