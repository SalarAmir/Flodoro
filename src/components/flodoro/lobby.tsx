import { useRef, useState, type ReactNode } from "react"
import {
  ArrowRight,
  Compass,
  Dice5,
  Fingerprint,
  Leaf,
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
  missions,
  scenes,
  type Discovery,
  type Mission,
  type Scene,
} from "@/lib/novelty"
import {
  MAX_FOCUS_RANGE_MINUTES,
  validateRange,
  workRange,
  type BreakMinutes,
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
import { BreakChoices } from "./break-choices"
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
  const [choice, setChoice] = useState({ mission, scene })

  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) setChoice({ mission, scene })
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
          <label htmlFor="mission-choice">Mission</label>
          <select
            id="mission-choice"
            value={choice.mission.id}
            onChange={(event) => {
              const selected = missions.find(
                (item) => item.id === event.target.value
              )
              if (selected) setChoice({ ...choice, mission: selected })
            }}
          >
            {missions.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <label htmlFor="scene-choice">Environment</label>
          <select
            id="scene-choice"
            value={choice.scene.id}
            onChange={(event) => {
              const selected = scenes.find(
                (item) => item.id === event.target.value
              )
              if (selected) setChoice({ ...choice, scene: selected })
            }}
          >
            {scenes.map((item) => (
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
  returning,
  preferredBreak,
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
  takeBreak,
  reduceMotion,
}: {
  returning: boolean
  preferredBreak: BreakMinutes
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
  takeBreak: (minutes: BreakMinutes) => void
  reduceMotion: boolean
}) {
  const { mode, customRange } = timerPreferences
  const shownRange = workRange(timerPreferences)
  const [range, setRange] = useState<RangeFields | null>(null)
  const revealed = discovery !== null && duration !== null && !opening
  const mission = discovery?.mission ?? defaultMission
  const scene = discovery?.scene ?? idleScene
  const caption = useRef<HTMLDivElement>(null)
  const rangeTrigger = useRef<HTMLButtonElement>(null)
  const bounds = range && { min: Number(range.min), max: Number(range.max) }
  const validation = bounds && validateRange(bounds)
  const rangeError =
    validation && "error" in validation ? validation.error : null

  function closeRange() {
    setRange(null)
    rangeTrigger.current?.focus()
  }

  return (
    <>
      <div className="lobby-intro">
        <div>
          <span className="eyebrow">
            <Leaf aria-hidden="true" /> Focus lobby
          </span>
          <h1 tabIndex={-1}>A little room to focus.</h1>
          <p>
            {returning
              ? "Welcome back. Reveal a mission whenever you’re ready."
              : "Reveal a mission to see how much time you rolled. Start whenever you’re ready."}
          </p>
        </div>
        <LevelBadge xp={xp} showProgress reduceMotion={reduceMotion} />
      </div>
      <div className="lobby-layout">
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
              <>
                <span className="scene-tag">
                  <Compass aria-hidden="true" /> {scene.name}
                </span>
                <span
                  className="scene-tag mission-duration-tag"
                  aria-hidden="true"
                >
                  <Dice5 /> {duration} min
                </span>
              </>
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
                  className="scene-primary"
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
        <section className="setup-panel" aria-labelledby="setup-heading">
          <div className="setup-heading">
            <h2 id="setup-heading">Set up your session</h2>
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
                  <Dice5 aria-hidden="true" /> Random duration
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
              <div className="duration-box">
                <div>
                  <strong className="duration-value">
                    {shownRange.min === shownRange.max
                      ? shownRange.min
                      : revealed
                        ? duration
                        : shownRange.min + "–" + shownRange.max}{" "}
                    <span>min</span>
                  </strong>
                  <span className="duration-description">
                    {shownRange.min === shownRange.max
                      ? "Only one duration in this range"
                      : revealed
                        ? "Rolled from " +
                          shownRange.min +
                          "–" +
                          shownRange.max +
                          " min"
                        : "Rolled before each session"}
                  </span>
                </div>
                {revealed && (
                  <Action
                    className="reroll-button"
                    onClick={reroll}
                    disabled={range !== null || preparing}
                  >
                    <Shuffle aria-hidden="true" /> Reroll
                  </Action>
                )}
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
          <PrimaryAction
            className="start-action"
            disabled={!revealed || range !== null || preparing}
            onClick={start}
            reduceMotion={reduceMotion}
          >
            Start focus <ArrowRight aria-hidden="true" />
          </PrimaryAction>
        </section>
      </div>
      <div className="lobby-footer">
        <BreakChoices onChoose={takeBreak} preferred={preferredBreak} />
      </div>
    </>
  )
}
