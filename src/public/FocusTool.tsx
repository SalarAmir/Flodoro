import { useEffect, useState, useSyncExternalStore } from "react"
import { useAmbientPlayback } from "@/components/flodoro/ambient-playback"
import { Compass, Dice5, Pause, Play, RotateCcw, Square } from "lucide-react"
import {
  Action,
  SceneImage,
  sceneColors,
} from "@/components/flodoro/primitives"
import { scenes, sceneFor } from "@/lib/environments"
import { missionFor } from "@/lib/novelty"
import {
  countdownParts,
  MAX_FOCUS_RANGE_MINUTES,
  MINUTE_MS,
  remainingTime,
  sameRange,
  validateRange,
  workRange,
} from "@/lib/timer"
import { createPreviewTimer } from "./preview-timer"
import { capturePreviewTransition } from "./telemetry"
import { NumberField, useToolReady } from "./ToolForm"

const prompts = {
  Focus:
    "Spend this block on one task. Write down the next step before you begin.",
  Reading: "Read one section and summarize it in one sentence.",
  Studying:
    "Try a short set of questions with your notes closed, then check your work.",
  Writing: "Draft one small section and mark any details to check later.",
}

type Task = keyof typeof prompts

export function FocusTool({
  kind,
  defaultScene,
}: {
  kind: "random" | "flexible" | "rewards" | "study" | "challenge"
  defaultScene: string
}) {
  const [store] = useState(() =>
    createPreviewTimer(kind, (action, previous, next, fixed) =>
      capturePreviewTransition(kind, action, previous, next, fixed)
    )
  )
  const interactive = useToolReady()
  const {
    data,
    now,
    fixed: preparedFixed,
  } = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot
  )
  const { timer } = data
  const shownRange = workRange(data.preferences)
  const [fields, setFields] = useState<{
    min?: string
    max?: string
    length?: string
    fixed?: boolean
  }>({})
  const [room, setRoom] = useState<string | null>(null)
  const [task, setTask] = useState<Task>("Focus")
  const [playing, setPlaying] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const active = timer.status === "running" || timer.status === "paused"
  const ready = timer.status === "ready"
  const demo = kind === "rewards"
  const withMission = demo || kind === "challenge" || kind === "flexible"
  const fixed = kind === "study" && (fields.fixed ?? preparedFixed)
  const min = fields.min ?? String(preparedFixed ? 25 : shownRange.min)
  const max = fields.max ?? String(preparedFixed ? 55 : shownRange.max)
  const length = fields.length ?? String(preparedFixed ? shownRange.min : 25)
  const range = fixed
    ? { min: Number(length), max: Number(length) }
    : { min: Number(min), max: Number(max) }
  const validation = validateRange(range)
  const error = "error" in validation ? validation.error : undefined
  const selection =
    "session" in timer ? timer.session : ready ? timer.discovery : undefined
  const scene = sceneFor(selection?.sceneId ?? (room || defaultScene))
  const audio = useAmbientPlayback(playing ? scene.suggestedAudio : null, 25)
  const audible = playing && audio.armed && !audio.unavailable
  const mission =
    selection && "missionId" in selection
      ? missionFor(selection.missionId)
      : null
  const roomChoice =
    room ?? (withMission ? "" : (selection?.sceneId ?? defaultScene))
  const stale =
    ready &&
    (!sameRange(range, shownRange) ||
      preparedFixed !== fixed ||
      (!!roomChoice && selection?.sceneId !== roomChoice))
  const countdown = active
    ? countdownParts(remainingTime(timer, now)).text
    : ready
      ? countdownParts(timer.minutes * MINUTE_MS).text
      : timer.status === "completed"
        ? "00:00"
        : "—:—"

  useEffect(() => {
    if (timer.status !== "running") return
    const tick = () => store.dispatch({ type: "sync" })
    const interval = window.setInterval(tick, 250)
    window.addEventListener("pageshow", tick)
    document.addEventListener("visibilitychange", tick)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener("pageshow", tick)
      document.removeEventListener("visibilitychange", tick)
    }
  }, [timer.status, store])

  function control(type: "pause" | "resume" | "reset" | "end") {
    if (active) store.dispatch({ type, sessionId: timer.session.id })
  }

  return (
    <section
      className="tool-board"
      aria-label={demo ? "Mission reveal demo" : "Focus timer"}
    >
      <div className="tool-visual" style={sceneColors(scene)}>
        <SceneImage scene={scene} loading="eager" fetchPriority="high" />
        <div className="tool-clock">
          <span>
            <Compass aria-hidden="true" /> {scene.name}
          </span>
          <div
            className="tool-time"
            role="timer"
            aria-label={active ? "Time remaining" : "Selected duration"}
          >
            {countdown}
          </div>
          <p role="status">
            {timer.status === "paused"
              ? "Paused"
              : timer.status === "running"
                ? "Focus in progress"
                : timer.status === "completed"
                  ? timer.outcome === "elapsed"
                    ? "Focus complete."
                    : "Session ended."
                  : ready
                    ? `${timer.minutes} minutes ready${demo ? " in the demo" : ""}`
                    : "Your time appears here"}
          </p>
        </div>
      </div>
      <form
        className="tool-controls"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          setSubmitted(true)
          if (!error && !active) store.prepare(range, fixed, roomChoice || null)
        }}
      >
        <h2>
          {demo
            ? "Mission reveal demo"
            : withMission
              ? "Prepare a challenge"
              : kind === "study"
                ? "Set up a study block"
                : "Set your focus range"}
        </h2>
        {demo && (
          <p className="tool-note">
            Preview only. Reveals here leave your XP and collection untouched.
          </p>
        )}
        <fieldset
          disabled={active || !interactive}
          aria-describedby={submitted && error ? "tool-range-error" : undefined}
        >
          <legend className="sr-only">Timer settings</legend>
          {kind === "study" && (
            <label className="tool-field">
              Session type
              <select
                className="fd-input"
                value={fixed ? "fixed" : "random"}
                onChange={(event) =>
                  setFields({
                    ...fields,
                    fixed: event.target.value === "fixed",
                  })
                }
              >
                <option value="random">Randomize within a range</option>
                <option value="fixed">Use a set length</option>
              </select>
            </label>
          )}
          {fixed ? (
            <NumberField
              label="Study minutes"
              min={1}
              max={MAX_FOCUS_RANGE_MINUTES}
              value={length}
              onChange={(event) =>
                setFields({ ...fields, length: event.target.value })
              }
            />
          ) : (
            <div className="tool-fields">
              <NumberField
                label="Minimum minutes"
                min={1}
                max={MAX_FOCUS_RANGE_MINUTES}
                value={min}
                onChange={(event) =>
                  setFields({ ...fields, min: event.target.value })
                }
              />
              <NumberField
                label="Maximum minutes"
                min={1}
                max={MAX_FOCUS_RANGE_MINUTES}
                value={max}
                onChange={(event) =>
                  setFields({ ...fields, max: event.target.value })
                }
              />
            </div>
          )}
          {kind === "study" || withMission ? (
            <label className="tool-field">
              Environment
              <select
                className="fd-input"
                value={roomChoice}
                onChange={(event) => setRoom(event.target.value)}
              >
                {withMission && <option value="">Surprise me</option>}
                {scenes.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {withMission && !demo && (
            <label className="tool-field">
              Task category
              <select
                className="fd-input"
                value={task}
                onChange={(event) => setTask(event.target.value as Task)}
              >
                {Object.keys(prompts).map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
          )}
        </fieldset>
        {submitted && error && (
          <p className="tool-error" role="alert" id="tool-range-error">
            {error}
          </p>
        )}
        {withMission && (
          <div aria-live="polite">
            {mission && (
              <div className="tool-reveal" key={mission.id}>
                <strong>{mission.name}</strong>
                <p>{!demo ? prompts[task] : mission.description}</p>
              </div>
            )}
          </div>
        )}
        {ready && stale && !demo && (
          <p className="tool-note">
            Prepare again to use your updated choices.
          </p>
        )}
        <div className="tool-actions">
          {!active && (
            <Action
              type="submit"
              primary={!ready || demo}
              disabled={!interactive}
            >
              <Dice5 aria-hidden="true" />{" "}
              {fixed
                ? "Prepare timer"
                : withMission
                  ? ready
                    ? "Reroll mission"
                    : "Reveal mission"
                  : "Randomize"}
            </Action>
          )}
          {ready && !demo && (
            <Action primary disabled={stale || !!error} onClick={store.start}>
              <Play aria-hidden="true" /> Start
            </Action>
          )}
          {active && (
            <>
              <Action
                primary
                onClick={() =>
                  control(timer.status === "paused" ? "resume" : "pause")
                }
              >
                <Pause aria-hidden="true" />
                {timer.status === "paused" ? "Resume" : "Pause"}
              </Action>
              <Action onClick={() => control("reset")}>
                <RotateCcw aria-hidden="true" /> Reset
              </Action>
              <Action onClick={() => control("end")}>
                <Square aria-hidden="true" /> End
              </Action>
            </>
          )}
        </div>
        {!demo && (
          <p className="tool-note">
            This timer stays in this tab. Your Flodoro sessions and rewards are
            separate.
          </p>
        )}
        {kind === "flexible" && (
          <div className="tool-audio">
            <Action
              aria-pressed={audible}
              disabled={!interactive}
              onClick={() => {
                if (audible) setPlaying(false)
                else {
                  audio.arm()
                  setPlaying(true)
                }
              }}
            >
              Ambient sound {audible ? "on" : "off"}
            </Action>
            {audio.unavailable && (
              <p className="tool-note" role="status">
                Audio is unavailable. You can continue in silence.
              </p>
            )}
          </div>
        )}
      </form>
    </section>
  )
}
