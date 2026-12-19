import { useState } from "react"
import {
  ArrowRight,
  Check,
  Compass,
  Dice5,
  Gem,
  Headphones,
  Leaf,
  Plus,
} from "lucide-react"

import { scenes, soundscapes } from "@/lib/environments"
import type { AccountAvailability } from "@/lib/backend/config"
import { Action, SceneImage, sceneColors } from "./primitives"
import { RouteLink } from "./route-link"

const benefits = [
  {
    icon: Dice5,
    title: "Beat task paralysis with randomized sessions",
    description:
      "Pick one thing to work on. A surprise duration gives you a place to start without having to decide how long to spend.",
  },
  {
    icon: Compass,
    title: "Step into illustrated worlds",
    description:
      "Settle into a forest, an observatory, or a workshop in the clouds. A familiar ritual can make the next task feel more approachable.",
  },
  {
    icon: Gem,
    title: "Earn rewards as you focus",
    description:
      "Completed sessions earn XP, keepsakes, and progress toward a Special Rest. Your collection grows at your own pace.",
  },
]

const freeFeatures = [
  "Randomized focus timer and earned timed breaks",
  "Starter illustrated worlds and soundscapes",
  "Earnable rewards and keepsakes",
  "Progress saved on this device",
]

const accountFeatures = [
  "Everything available to guests",
  "Cloud-saved XP, keepsakes and focus progress",
  "Focus history and statistics across devices",
  "Optional focus-style discovery after signup",
]

const plusFeatures = [
  "Additional worlds and progression experiences",
  "Advanced focus insights",
]

const questions = [
  {
    question: "Do I need an account?",
    answer:
      "No. Open Flodoro and reveal a session. The timer, current worlds, and rewards are free to use in your browser.",
  },
  {
    question: "How do randomized sessions work?",
    answer:
      "Flodoro rolls a whole-minute duration between 25 and 55 minutes by default. You can set your own range and reroll before starting. You always see the duration before the timer begins.",
  },
  {
    question: "What happens to my saved rewards?",
    answer: "Guest progress is saved on this device.",
  },
  {
    question: "Can I use Flodoro+ today?",
    answer:
      "Flodoro+ is still in planning. The timer and all currently available worlds are free today.",
  },
]

function WorldPreview({ saveLabel }: { saveLabel: string }) {
  const [preview, setPreview] = useState<(typeof scenes)[number]>(scenes[0])
  const soundtrack = soundscapes.find(({ id }) => id === preview.suggestedAudio)

  return (
    <section className="landing-preview" aria-labelledby="world-preview">
      <div className="landing-preview-copy">
        <h2 id="world-preview">A world for the work in front of you</h2>
        <ul className="landing-mechanics">
          <li>
            <Leaf aria-hidden="true" />
            <div>
              <strong>Zero account friction</strong>
              <p>Open the timer and begin whenever you’re ready.</p>
            </div>
          </li>
          <li>
            <Gem aria-hidden="true" />
            <div>
              <strong>Progress storage</strong>
              <p>{saveLabel}</p>
            </div>
          </li>
          <li>
            <Headphones aria-hidden="true" />
            <div>
              <strong>Cozy soundscapes &amp; worlds</strong>
              <p>Choose an atmosphere and turn on sound whenever you like.</p>
            </div>
          </li>
        </ul>
      </div>
      <div className="landing-preview-world">
        <figure
          className="landing-world-frame"
          style={sceneColors(preview)}
          aria-live="polite"
        >
          <SceneImage
            scene={preview}
            sizes="(max-width: 41rem) calc(100vw - 3.5rem), 600px"
            loading="lazy"
          />
          <figcaption>
            <strong>{preview.name}</strong>
            <span>{soundtrack?.name}</span>
          </figcaption>
        </figure>
        <div
          className="landing-world-controls"
          role="group"
          aria-label="Preview an illustrated world"
        >
          {scenes.map((scene) => (
            <Action
              key={scene.id}
              aria-pressed={scene.id === preview.id}
              className="landing-world-option"
              onClick={() => setPreview(scene)}
            >
              {scene.name}
            </Action>
          ))}
        </div>
      </div>
    </section>
  )
}

function FeatureList({ features }: { features: readonly string[] }) {
  return (
    <ul className="landing-plan-features">
      {features.map((feature) => (
        <li key={feature}>
          <Check aria-hidden="true" />
          {feature}
        </li>
      ))}
    </ul>
  )
}

export function LobbyDetails({ saveLabel }: { saveLabel: string }) {
  return (
    <div className="landing-details">
      <section className="landing-section" aria-labelledby="why-flodoro">
        <h2 id="why-flodoro">Why Flodoro works</h2>
        <div className="landing-benefits">
          {benefits.map(({ icon: Icon, title, description }) => (
            <article key={title} className="landing-benefit">
              <span className="landing-benefit-icon">
                <Icon aria-hidden="true" />
              </span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>
      <WorldPreview saveLabel={saveLabel} />
    </div>
  )
}

export function LandingPricing({
  availability,
  onOpenTimer,
  onJoin,
}: {
  availability: AccountAvailability
  onOpenTimer: () => void
  onJoin: () => void
}) {
  const signup = availability === "signup"
  return (
    <div className="landing-details">
      <section className="landing-section" aria-labelledby="flodoro-pricing">
        <h2 id="flodoro-pricing">Keep your little room forever.</h2>
        <div
          className="landing-pricing"
          data-free-account={availability !== "guest"}
        >
          <article className="landing-plan">
            <div className="landing-plan-heading">
              <h3>Free guest</h3>
            </div>
            <p className="landing-plan-price">
              <strong>$0</strong>
              <span> forever</span>
            </p>
            <FeatureList features={freeFeatures} />
            <RouteLink
              className="landing-return"
              href="/app#focus-timer"
              onClick={onOpenTimer}
            >
              Try as guest <ArrowRight aria-hidden="true" />
            </RouteLink>
          </article>
          {availability !== "guest" && (
            <article className="landing-plan landing-plan-account">
              <div className="landing-plan-heading">
                <h3>Free account</h3>
              </div>
              <p className="landing-plan-price">
                <strong>$0</strong>
                <span> forever</span>
              </p>
              <FeatureList
                features={
                  signup ? accountFeatures : accountFeatures.slice(0, -1)
                }
              />
              <RouteLink
                primary={signup}
                href={signup ? "/signup" : "/login"}
                onClick={onJoin}
              >
                {signup ? "Create free account" : "Sign in"}{" "}
                <ArrowRight aria-hidden="true" />
              </RouteLink>
            </article>
          )}
          <article className="landing-plan landing-plan-plus">
            <div className="landing-plan-heading">
              <h3>Flodoro+</h3>
              <span className="landing-plan-state">Planned</span>
            </div>
            <FeatureList features={plusFeatures} />
          </article>
        </div>
      </section>

      <section
        className="landing-section landing-faq"
        aria-labelledby="flodoro-faq"
      >
        <h2 id="flodoro-faq">A few common questions</h2>
        <div className="landing-questions">
          {questions.map(({ question, answer }) => (
            <details key={question}>
              <summary>
                {question}
                <Plus aria-hidden="true" />
              </summary>
              <p>
                {answer}
                {question === "What happens to my saved rewards?" &&
                  availability !== "guest" &&
                  " With an account, your rewards and focus history sync across devices."}
              </p>
            </details>
          ))}
        </div>
      </section>
    </div>
  )
}
