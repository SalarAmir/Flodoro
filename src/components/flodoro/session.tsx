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
  Volume2,
  VolumeX,
} from "lucide-react"
import * as m from "motion/react-m"

import {
  completionMessageFor,
  environmentStage,
  missionFor,
  sceneFor,
} from "@/lib/novelty"
import { keepsakeFor, type CompletionReward } from "@/lib/rewards"
import {
  countdownParts,
  MINUTE_MS,
  remainingTime,
  type ActiveTimer,
  type Session,
} from "@/lib/timer"
import { BreakChoices } from "./break-choices"
import { CompletionRewards } from "./completion-rewards"
import { RestProgress } from "./rest-progress"
import type { RestBalance } from "@/lib/rest"
import type { RestCredits } from "@/lib/rest-credits"
import { EnvironmentDetails } from "./environment-details"
import {
  Action,
  KeepsakeSeal,
  LanternMark,
  Meter,
  PrimaryAction,
  SceneImage,
  sceneColors,
  timing,
} from "./primitives"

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
      const remaining = remainingTime(timer, now)
      if (remaining === 0) {
        setObservedAt(now)
        onDeadline()
        return
      }
      if (document.hidden) {
        // Keep the deadline alert scheduled without painting a hidden countdown.
        const maxBrowserTimeout = 2_147_483_647
        timeout = window.setTimeout(
          update,
          Math.min(remaining, maxBrowserTimeout)
        )
      } else {
        setObservedAt(now)
        timeout = window.setTimeout(update, remaining % 1000 || 1000)
      }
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
  quietMode,
  reduceMotion,
  ambience,
}: {
  timer: ActiveTimer
  onEnd: () => void
  onPause: () => void
  onResume: () => void
  onReset: () => void
  onDeadline: () => void
  quietMode: boolean
  reduceMotion: boolean
  ambience?: {
    muted: boolean
    armed: boolean
    unavailable: boolean
    onPress: () => void
  }
}) {
  const { session } = timer
  const paused = timer.status === "paused"
  const work = session.kind === "work"
  const retreat = "variant" in session && session.variant === "retreat"
  const canPause = session.mode === "pausable"
  const scene = sceneFor(session.sceneId)
  const mission = work ? missionFor(session.missionId) : null
  const keepsake = work ? keepsakeFor(session.keepsakeId) : undefined
  const remaining = useRemainingTime(timer, onDeadline)
  const display = countdownParts(remaining)
  const progress = (1 - remaining / (session.minutes * MINUTE_MS)) * 100
  const [settled, setSettled] = useState(false)
  const skip = useRef<HTMLButtonElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const retreatEntrance = retreat && !reduceMotion && !settled
  useEffect(() => {
    if (!retreatEntrance) return
    const id = window.setTimeout(() => {
      if (document.activeElement === skip.current) heading.current?.focus()
      setSettled(true)
    }, 850)
    return () => window.clearTimeout(id)
  }, [retreatEntrance])

  return (
    <div
      className="focus-stage"
      data-environment={scene.id}
      style={sceneColors(scene)}
    >
      <SceneImage scene={scene} />
      <div className="focus-stage-shade" aria-hidden="true" />
      {retreatEntrance && (
        <m.div
          className="retreat-entrance"
          aria-hidden="true"
          initial={{ opacity: 0.55 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.75, ease: "easeOut" }}
        />
      )}
      {(work || retreat) && !quietMode && (
        <EnvironmentDetails
          scene={scene}
          stage={environmentStage(progress)}
          reduceMotion={reduceMotion}
        />
      )}
      <div className="focus-stage-content">
        <span className="focus-tag">
          <span aria-hidden="true" />{" "}
          {mission?.name ??
            (retreat ? "Special Rest" : session.minutes + "-minute break")}
        </span>
        <h1 tabIndex={-1} ref={heading}>
          {work
            ? session.task || "Open focus"
            : retreat
              ? "Rest Retreat"
              : "A moment to reset."}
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
        <div className="focus-extras">
          {ambience && (
            <Action className="focus-secondary" onClick={ambience.onPress}>
              {ambience.armed && !ambience.muted ? (
                <Volume2 aria-hidden="true" />
              ) : (
                <VolumeX aria-hidden="true" />
              )}
              {ambience.muted || !ambience.armed
                ? "Play ambience"
                : "Mute ambience"}
            </Action>
          )}
          {retreatEntrance && (
            <Action
              className="focus-secondary"
              ref={skip}
              onClick={() => {
                heading.current?.focus()
                setSettled(true)
              }}
            >
              Skip animation
            </Action>
          )}
        </div>
        {ambience?.unavailable && (
          <p className="focus-state" role="status">
            Ambience couldn’t start. You can try again.
          </p>
        )}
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
  receipt,
  rest,
  restCredits,
  onRest,
  preferredBreak,
  completed,
  done,
  next,
  takeBreak,
  reduceMotion,
}: {
  session: Session
  receipt: CompletionReward | null
  rest: RestBalance
  restCredits: RestCredits
  onRest?: () => void
  preferredBreak: number
  completed: boolean
  done: () => void
  next: () => void
  takeBreak?: (minutes: number, redemptions: number) => void
  reduceMotion: boolean
}) {
  const work = session.kind === "work"
  const finishedFocus = work && completed
  const [motionFinished, setMotionFinished] = useState(false)
  const animateCompletion = finishedFocus && !reduceMotion && !motionFinished
  const skipButton = useRef<HTMLButtonElement>(null)
  const doneButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!animateCompletion) return
    const timeout = window.setTimeout(() => {
      if (document.activeElement === skipButton.current)
        doneButton.current?.focus()
      setMotionFinished(true)
    }, 850)
    return () => window.clearTimeout(timeout)
  }, [animateCompletion])

  const scene = sceneFor(session.sceneId)
  const heading = work
    ? completed
      ? "Focus complete."
      : "Session ended."
    : "variant" in session
      ? completed
        ? "Retreat complete."
        : "Retreat ended."
      : completed
        ? "Break complete."
        : "Break ended."
  const description = finishedFocus
    ? session.task
    : work
      ? "You can stop here. Your earned XP and keepsakes stay with you."
      : "Take the next step whenever you’re ready."

  return (
    <div className="result-layout">
      <section
        className="result-art"
        aria-label={scene.name}
        style={sceneColors(scene)}
      >
        <SceneImage scene={scene} />
        <div className="result-art-caption">
          <LanternMark /> {scene.name}
        </div>
      </section>
      <section className="result-panel">
        {finishedFocus ? (
          <m.div
            key={animateCompletion ? "animated-seal" : "settled-seal"}
            className="result-seal"
            initial={
              animateCompletion
                ? { opacity: 0.7, scale: 0.8, rotate: -9 }
                : false
            }
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{
              duration: animateCompletion ? timing.reward : 0,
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
        {animateCompletion && (
          <Action
            ref={skipButton}
            className="inline-action result-skip"
            onClick={() => {
              doneButton.current?.focus()
              setMotionFinished(true)
            }}
          >
            Skip animation
          </Action>
        )}
        {finishedFocus && (
          <p className="result-mission">
            {missionFor(session.missionId).name} ·{" "}
            {session.minutes.toLocaleString()} minutes
          </p>
        )}
        {description && <p className="result-description">{description}</p>}
        {finishedFocus && (
          <p className="completion-note">{completionMessageFor(session.id)}</p>
        )}
        {finishedFocus && receipt && (
          <CompletionRewards
            key={animateCompletion ? "animated-rewards" : "settled-rewards"}
            receipt={receipt}
            minutes={session.minutes}
            animated={animateCompletion}
          />
        )}
        {finishedFocus ? (
          <div className="result-actions">
            <BreakChoices
              credits={restCredits}
              onChoose={takeBreak}
              preferred={preferredBreak}
              award={receipt?.credits}
              animated={animateCompletion}
              primary
            />
            <RestProgress
              balance={rest}
              award={receipt?.rest}
              onRedeem={onRest}
              animated={animateCompletion}
            />
            <div className="result-next">
              <Action ref={doneButton} onClick={done}>
                Save for later
              </Action>
              <Action className="inline-action" onClick={next}>
                <Timer aria-hidden="true" /> Continue focusing
              </Action>
            </div>
          </div>
        ) : (
          <PrimaryAction
            ref={doneButton}
            onClick={done}
            reduceMotion={reduceMotion}
          >
            Done <Check aria-hidden="true" />
          </PrimaryAction>
        )}
      </section>
    </div>
  )
}
