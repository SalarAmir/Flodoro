import { useEffect, useRef, useState } from "react"
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  Coffee,
  Compass,
  Feather,
  Headphones,
  Orbit,
  Pause,
  Sparkles,
  Sun,
  Timer,
  Zap,
} from "lucide-react"
import * as m from "motion/react-m"

import { browserAnalytics } from "@/lib/browser-beta"
import { scenes } from "@/lib/environments"
import {
  focusProfile,
  focusQuestions,
  type FocusAnswers,
} from "@/lib/focus-style"
import {
  browserOnboardingStorage,
  saveFocusOnboarding,
} from "@/lib/backend/onboarding"
import { FIRST_MISSION_URL } from "@/lib/routes"
import { DEFAULT_RANGE } from "@/lib/timer"
import {
  Action,
  LanternMark,
  Meter,
  SceneImage,
  sceneColors,
} from "./primitives"
import { navigate, RouteLink } from "./route-link"

const questionIcons = [
  Timer,
  Sun,
  Zap,
  Clock3,
  Coffee,
  Headphones,
  Pause,
  Sparkles,
  Feather,
]
const calibrationNotes = [
  "Gathering your focus preferences…",
  "Discovering your focus patterns…",
  "Your focus style is taking shape…",
]
const milestoneDelay = 800

function ProfileMap({ reduceMotion }: { reduceMotion: boolean }) {
  return (
    <m.svg className="profile-map" viewBox="0 0 240 184" aria-hidden="true">
      <ellipse
        cx="120"
        cy="92"
        rx="100"
        ry="69"
        fill="none"
        stroke="currentColor"
        opacity=".22"
      />
      <ellipse
        cx="120"
        cy="92"
        rx="76"
        ry="47"
        fill="none"
        stroke="currentColor"
        opacity=".3"
        transform="rotate(-32 120 92)"
      />
      <m.path
        d="M37 53 89 108 120 92 178 40m-58 52 63 47M89 108l-37 34"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        initial={reduceMotion ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: reduceMotion ? 0 : 1.65 }}
      />
      {[
        [37, 53],
        [89, 108],
        [178, 40],
        [183, 139],
        [52, 142],
      ].map(([x, y], i) => (
        <m.circle
          key={x}
          cx={x}
          cy={y}
          r={i === 1 ? 6 : 4}
          fill="currentColor"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: reduceMotion ? 0 : i * 0.19 }}
        />
      ))}
      <circle
        cx="120"
        cy="92"
        r="20"
        fill="var(--secondary)"
        stroke="currentColor"
      />
      <path
        d="M120 79v26m-13-13h26m-21-8 16 16m0-16-16 16"
        stroke="currentColor"
        strokeLinecap="round"
      />
    </m.svg>
  )
}

export default function FocusOnboarding({
  reduceMotion,
  userId,
}: {
  reduceMotion: boolean
  userId: string
}) {
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<FocusAnswers>({})
  const [stage, setStage] = useState<
    "intro" | "questions" | "mapping" | "profile"
  >("intro")
  const [milestone, setMilestone] = useState(0)
  const heading = useRef<HTMLHeadingElement>(null)
  const question = focusQuestions[step]
  const Icon = questionIcons[step]
  const scene = scenes[1]
  const profile = stage === "profile" ? focusProfile(answers) : null
  const last = step === focusQuestions.length - 1

  useEffect(() => {
    heading.current?.focus()
  }, [stage, step])

  useEffect(() => {
    if (stage !== "mapping") return
    const timeouts = [
      window.setTimeout(() => setMilestone(1), milestoneDelay),
      window.setTimeout(() => setMilestone(2), milestoneDelay * 2),
      window.setTimeout(() => setStage("profile"), milestoneDelay * 3),
    ]
    return () => timeouts.forEach(window.clearTimeout)
  }, [stage])

  useEffect(() => {
    if (stage === "profile")
      browserAnalytics.captureOnce("focus_profile_viewed")
  }, [stage])

  function continueToNext() {
    if (answers[question.id] === undefined) return
    if (!last) {
      setStep(step + 1)
      return
    }
    if (!focusProfile(answers)) return
    setStage(reduceMotion ? "profile" : "mapping")
  }

  function leave(path = "/app") {
    const completed = stage === "profile" || stage === "mapping"
    saveFocusOnboarding(
      browserOnboardingStorage,
      userId,
      completed ? "completed" : "skipped"
    )
    browserAnalytics.captureOnce(
      completed ? "onboarding_completed" : "onboarding_skipped"
    )
    navigate(path, true)
  }

  return (
    <>
      <header className="experience-header">
        <div className="experience-shell experience-header-inner">
          <RouteLink href="/app" className="experience-brand">
            <span>
              <LanternMark />
            </span>{" "}
            Flodoro
          </RouteLink>
          {stage === "questions" && (
            <Action onClick={() => leave()}>Skip for now</Action>
          )}
        </div>
      </header>
      <main
        id="main-content"
        className="experience-shell onboarding-layout"
        tabIndex={-1}
      >
        <aside className="onboarding-art" style={sceneColors(scene)}>
          <SceneImage scene={scene} sizes="480px" />
          <div className="onboarding-art-copy">
            <Orbit aria-hidden="true" />
            <strong>
              {stage === "profile"
                ? "One mission at a time."
                : "Discover your focus style"}
            </strong>
            <p>
              {stage === "profile"
                ? "Reveal a randomized focus mission whenever you’re ready."
                : "Nine questions, one playful profile. Your answers stay on this page."}
            </p>
          </div>
        </aside>
        <section
          className="onboarding-paper"
          aria-labelledby="onboarding-title"
        >
          {stage === "intro" && (
            <div className="onboarding-intro">
              <span className="experience-icon">
                <Compass aria-hidden="true" />
              </span>
              <h1 id="onboarding-title" tabIndex={-1} ref={heading}>
                Let’s discover how you focus.
              </h1>
              <p>
                Answer a few quick questions to discover your focus personality,
                or jump straight into your first mission.
              </p>
              <div className="experience-actions">
                <Action
                  primary
                  onClick={() => {
                    browserAnalytics.captureOnce("onboarding_started")
                    setStage("questions")
                  }}
                >
                  Discover my focus style <ArrowRight aria-hidden="true" />
                </Action>
                <Action onClick={() => leave()}>Skip for now</Action>
              </div>
            </div>
          )}
          {stage === "questions" && (
            <form
              onSubmit={(event) => {
                event.preventDefault()
                continueToNext()
              }}
            >
              <div className="onboarding-progress">
                <span>
                  Question {step + 1} of {focusQuestions.length}
                </span>
                <Meter
                  label="Questionnaire progress"
                  max={focusQuestions.length}
                  value={step + 1}
                  reduceMotion={reduceMotion}
                />
              </div>
              <m.div
                key={question.id}
                initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.18 }}
              >
                <div className="onboarding-question-heading">
                  <span className="experience-icon">
                    <Icon aria-hidden="true" />
                  </span>
                  <h1 id="onboarding-title" tabIndex={-1} ref={heading}>
                    {question.prompt}
                  </h1>
                </div>
                <fieldset
                  className="onboarding-answers"
                  aria-labelledby="onboarding-title"
                >
                  {question.options.map((option, index) => (
                    <label className="onboarding-answer" key={option}>
                      <input
                        className="sr-only"
                        type="radio"
                        name={question.id}
                        value={index}
                        checked={answers[question.id] === index}
                        onChange={() =>
                          setAnswers({ ...answers, [question.id]: index })
                        }
                      />
                      <span
                        className="onboarding-answer-mark"
                        aria-hidden="true"
                      >
                        <Check />
                      </span>
                      <span>{option}</span>
                    </label>
                  ))}
                </fieldset>
              </m.div>
              <div className="onboarding-actions">
                {step === 0 ? (
                  <Action onClick={() => setStage("intro")}>
                    <ArrowLeft aria-hidden="true" /> Back
                  </Action>
                ) : (
                  <Action onClick={() => setStep(step - 1)}>
                    <ArrowLeft aria-hidden="true" /> Back
                  </Action>
                )}
                <Action
                  primary
                  type="submit"
                  disabled={answers[question.id] === undefined}
                >
                  {last ? "Reveal my focus style" : "Continue"}{" "}
                  <ArrowRight aria-hidden="true" />
                </Action>
              </div>
            </form>
          )}
          {stage === "mapping" && (
            <div className="onboarding-map">
              <h1 id="onboarding-title" tabIndex={-1} ref={heading}>
                Your focus style is taking shape
              </h1>
              <ProfileMap reduceMotion={reduceMotion} />
              <p role="status">{calibrationNotes[milestone]}</p>
              <Meter
                label="Profile reveal progress"
                max={calibrationNotes.length}
                value={milestone + 1}
                reduceMotion={reduceMotion}
              />
              <Action
                className="onboarding-skip-animation"
                onClick={() => setStage("profile")}
              >
                Skip animation <ArrowRight aria-hidden="true" />
              </Action>
            </div>
          )}
          {profile && (
            <m.div
              className="focus-profile"
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.24 }}
            >
              <span className="experience-icon">
                <Compass aria-hidden="true" />
              </span>
              <div>
                <span className="eyebrow">Welcome to Flodoro</span>
                <h1 id="onboarding-title" tabIndex={-1} ref={heading}>
                  {profile.name}
                </h1>
                <p>{profile.description}</p>
              </div>
              <dl className="profile-preferences">
                {profile.preferences.map(({ label, value }) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="profile-range">
                <Timer aria-hidden="true" /> Flodoro draws a whole-minute
                duration between {DEFAULT_RANGE.min} and {DEFAULT_RANGE.max}{" "}
                minutes by default. You can customize the range in the app.
              </p>
              <div className="experience-actions">
                <Action primary onClick={() => leave(FIRST_MISSION_URL)}>
                  Reveal my first mission <ArrowRight aria-hidden="true" />
                </Action>
                <Action onClick={() => leave()}>Open Flodoro</Action>
              </div>
              <p className="onboarding-note">
                Your profile is a playful description based on the session style
                you picked. Your app settings stay as they are.
              </p>
            </m.div>
          )}
        </section>
      </main>
    </>
  )
}
