import { useEffect, useRef, useState, type ReactNode } from "react"
import { AlertDialog } from "@base-ui/react/alert-dialog"
import {
  Check,
  Coffee,
  Pause,
  Play,
  RotateCcw,
  Square,
  Timer,
} from "lucide-react"
import * as m from "motion/react-m"

import {
  countdownParts,
  MINUTE_MS,
  remainingTime,
  type ActiveTimer,
  type BreakMinutes,
  type Session,
} from "@/lib/timer"
import { BreakChoices } from "./break-choices"
import {
  Action,
  KeepsakeSeal,
  LanternMark,
  Meter,
  PrimaryAction,
  SceneImage,
  timing,
} from "./primitives"
import { keepsakes, missions, sceneFor } from "./preview"

function FocusConfirmation({
  label,
  title,
  description,
  onConfirm,
  children,
  cancelLabel = "Keep session",
}: {
  label: string
  title: string
  description: string
  onConfirm: () => void
  children: ReactNode
  cancelLabel?: string
}) {
  const keepButton = useRef<HTMLButtonElement>(null)

  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger render={<Action className="focus-secondary" />}>
        {children} {label}
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fd-scrim" />
        <AlertDialog.Popup
          className="fd-dialog fd-alert"
          initialFocus={keepButton}
        >
          <AlertDialog.Title>{title}</AlertDialog.Title>
          <AlertDialog.Description>{description}</AlertDialog.Description>
          <div className="dialog-actions">
            <AlertDialog.Close ref={keepButton} render={<Action primary />}>
              {cancelLabel}
            </AlertDialog.Close>
            <AlertDialog.Close render={<Action />} onClick={onConfirm}>
              {label}
            </AlertDialog.Close>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}

function useRemainingTime(timer: ActiveTimer, onDeadline: () => void) {
  const [observedAt, setObservedAt] = useState(Date.now)

  useEffect(() => {
    if (timer.status !== "running") return

    let timeout: number
    function update() {
      window.clearTimeout(timeout)
      const now = Date.now()
      setObservedAt(now)
      const remaining = remainingTime(timer, now)
      if (remaining === 0) onDeadline()
      else timeout = window.setTimeout(update, remaining % 1000 || 1000)
    }

    timeout = window.setTimeout(update, 0)
    document.addEventListener("visibilitychange", update)
    window.addEventListener("focus", update)
    return () => {
      window.clearTimeout(timeout)
      document.removeEventListener("visibilitychange", update)
      window.removeEventListener("focus", update)
    }
  }, [timer, onDeadline])

  return remainingTime(timer, observedAt)
}

export function FocusSession({
  timer,
  onEnd,
  onPause,
  onResume,
  onReset,
  onDeadline,
  reduceMotion,
}: {
  timer: ActiveTimer
  onEnd: () => void
  onPause: () => void
  onResume: () => void
  onReset: () => void
  onDeadline: () => void
  reduceMotion: boolean
}) {
  const { session } = timer
  const paused = timer.status === "paused"
  const work = session.kind === "work"
  const canPause = session.mode === "pausable"
  const scene = sceneFor(session.sceneId)
  const mission = work
    ? (missions.find((item) => item.id === session.missionId) ?? missions[0])
    : null
  const keepsake = work
    ? keepsakes.find((item) => item.id === session.keepsakeId)
    : null
  const remaining = useRemainingTime(timer, onDeadline)
  const display = countdownParts(remaining)
  const progress = (1 - remaining / (session.minutes * MINUTE_MS)) * 100

  return (
    <div className="focus-stage">
      <SceneImage scene={scene} />
      <m.div
        className="focus-stage-shade"
        aria-hidden="true"
        initial={reduceMotion ? false : { opacity: 1 }}
        animate={{ opacity: 0.9 }}
        transition={{
          duration: reduceMotion ? 0 : timing.reward,
          ease: "easeOut",
        }}
      />
      <div className="focus-stage-content">
        <span className="focus-tag">
          <span aria-hidden="true" />{" "}
          {mission?.name ?? session.minutes + "-minute break"}
        </span>
        <h1 tabIndex={-1}>
          {work ? session.task || "Open focus" : "A moment to reset."}
        </h1>
        <p
          className="clock-face"
          role="timer"
          data-compact={display.text.length > 7}
        >
          <span aria-hidden="true">{display.text}</span>
          <span className="sr-only">
            {display.hours > 0 && display.hours + " hours "}
            {display.minutes} minutes {display.seconds} seconds remaining
          </span>
        </p>
        <p className="focus-state" role="status">
          {paused
            ? "Paused"
            : !canPause
              ? "Unpausable · pausing is disabled"
              : work
                ? "Focus in progress"
                : "Break in progress"}
        </p>
        <Meter
          className="focus-meter"
          label="Session progress"
          value={Math.floor(progress * 10) / 10}
          reduceMotion={reduceMotion}
        />
        <div className="focus-actions">
          {canPause && (
            <Action
              className="focus-primary"
              onClick={paused ? onResume : onPause}
            >
              {paused ? (
                <Play aria-hidden="true" />
              ) : (
                <Pause aria-hidden="true" />
              )}{" "}
              {paused ? "Resume" : "Pause"}
            </Action>
          )}
          {canPause && work && (
            <FocusConfirmation
              label="Reset"
              title="Reset this timer?"
              description="The timer will return to its original duration and stay paused until you resume."
              cancelLabel="Keep current time"
              onConfirm={onReset}
            >
              <RotateCcw aria-hidden="true" />
            </FocusConfirmation>
          )}
          {work ? (
            <FocusConfirmation
              label="End session"
              title="End this session?"
              description="Your timer will stop. You can return whenever you’re ready."
              onConfirm={onEnd}
            >
              <Square aria-hidden="true" />
            </FocusConfirmation>
          ) : (
            <Action className="focus-secondary" onClick={onEnd}>
              <Square aria-hidden="true" /> End break
            </Action>
          )}
        </div>
      </div>
      {keepsake && (
        <span
          className="equipped-scene focus-keepsake"
          aria-label={keepsake.name + " equipped"}
        >
          <KeepsakeSeal keepsake={keepsake} />
        </span>
      )}
      <span className="focus-location">
        <LanternMark /> {scene.name}
      </span>
    </div>
  )
}

export function SessionResult({
  session,
  completed,
  done,
  next,
  takeBreak,
  reduceMotion,
}: {
  session: Session
  completed: boolean
  done: () => void
  next: () => void
  takeBreak: (minutes: BreakMinutes) => void
  reduceMotion: boolean
}) {
  const work = session.kind === "work"
  const finishedFocus = work && completed
  const scene = sceneFor(session.sceneId)
  const heading = work
    ? completed
      ? "Focus complete."
      : "Session ended."
    : completed
      ? "Break complete."
      : "Break ended."
  const description = finishedFocus
    ? session.task || session.minutes + " minutes of focus."
    : "Take the next step whenever you’re ready."

  return (
    <div className="result-layout">
      <section className="result-art" aria-label={scene.name}>
        <SceneImage scene={scene} />
        <div className="result-art-caption">
          <LanternMark /> {scene.name}
        </div>
      </section>
      <section className="result-panel">
        {finishedFocus ? (
          <m.div
            className="result-seal"
            initial={
              reduceMotion ? false : { opacity: 0, scale: 0.8, rotate: -9 }
            }
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{
              duration: reduceMotion ? 0 : timing.reward,
              ease: "easeOut",
            }}
          >
            <span className="result-icon">
              <Check aria-hidden="true" />
            </span>
          </m.div>
        ) : (
          <span className="result-icon">
            {work ? (
              <Check aria-hidden="true" />
            ) : (
              <Coffee aria-hidden="true" />
            )}
          </span>
        )}
        <h1 tabIndex={-1}>{heading}</h1>
        <p className="result-description">{description}</p>
        <PrimaryAction onClick={done} reduceMotion={reduceMotion}>
          Done <Check aria-hidden="true" />
        </PrimaryAction>
        {finishedFocus && (
          <div className="result-actions">
            <BreakChoices onChoose={takeBreak} />
            <Action className="inline-action" onClick={next}>
              <Timer aria-hidden="true" /> Prepare another session
            </Action>
          </div>
        )}
      </section>
    </div>
  )
}
