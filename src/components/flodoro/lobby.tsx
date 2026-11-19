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
  Shuffle,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react"
import { AnimatePresence } from "motion/react"
import * as m from "motion/react-m"

import {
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
  timing,
} from "./primitives"
import {
  missions,
  scenes,
  type Keepsake,
  type Mission,
  type ProfilePreview,
  type Scene,
} from "./preview"

type RangeFields = { min: string; max: string }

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
  task,
  setTask,
  timerPreferences,
  setMode,
  saveRange,
  duration,
  mission,
  scene,
  equipped,
  profile,
  reveal,
  reroll,
  onChoose,
  start,
  takeBreak,
  reduceMotion,
}: {
  task: string
  setTask: (task: string) => void
  timerPreferences: TimerPreferences
  setMode: (mode: PauseMode) => void
  saveRange: (range: DurationRange | null) => void
  duration: number | null
  mission: Mission
  scene: Scene
  equipped: Keepsake | undefined
  profile: ProfilePreview
  reveal: () => void
  reroll: () => void
  onChoose: (mission: Mission, scene: Scene) => void
  start: () => void
  takeBreak: (minutes: BreakMinutes) => void
  reduceMotion: boolean
}) {
  const { mode, customRange } = timerPreferences
  const shownRange = workRange(timerPreferences)
  const [range, setRange] = useState<RangeFields | null>(null)
  const revealed = duration !== null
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
          <p>Set an intention, then see where your focus takes you.</p>
        </div>
        <LevelBadge level={profile.level} xp={profile.xp} />
      </div>
      <div className="lobby-layout">
        <section className="mission-card" aria-label="Focus mission">
          <div className="mission-art">
            <AnimatePresence initial={false}>
              <m.div
                className="scene-frame"
                key={scene.id}
                initial={reduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduceMotion ? 0 : timing.reveal }}
              >
                <SceneImage scene={scene} />
              </m.div>
            </AnimatePresence>
            <span className="scene-tag">
              <Compass aria-hidden="true" /> {scene.name}
            </span>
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
              tabIndex={-1}
              ref={caption}
            >
              <m.div
                key={revealed ? mission.id : "mystery"}
                initial={reduceMotion ? false : { opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reduceMotion ? 0 : timing.reveal,
                  ease: "easeOut",
                }}
              >
                <h2>{revealed ? mission.name : "Mystery mission"}</h2>
                <p>
                  {revealed
                    ? mission.description
                    : "Reveal a mission and your focus time."}
                </p>
              </m.div>
            </div>
            <div className="mission-actions">
              {!revealed && (
                <Action
                  className="scene-primary"
                  onClick={() => {
                    reveal()
                    caption.current?.focus()
                  }}
                  disabled={range !== null}
                >
                  <Sparkles aria-hidden="true" /> Reveal
                </Action>
              )}
              <DirectChoice mission={mission} scene={scene} onChoose={onChoose}>
                Choose directly
              </DirectChoice>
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
                  <strong className="duration-value" aria-live="polite">
                    {revealed
                      ? duration
                      : shownRange.min + "–" + shownRange.max}{" "}
                    <span>min</span>
                  </strong>
                  <span className="duration-description">
                    {revealed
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
                    disabled={range !== null}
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
                        "Include at least two multiples of five within your range."}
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
            disabled={!revealed || range !== null}
            onClick={start}
            reduceMotion={reduceMotion}
          >
            Start focus <ArrowRight aria-hidden="true" />
          </PrimaryAction>
        </section>
      </div>
      <div className="lobby-footer">
        <BreakChoices onChoose={takeBreak} />
      </div>
    </>
  )
}
