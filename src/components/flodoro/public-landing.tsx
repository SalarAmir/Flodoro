import { lazy, Suspense, useState } from "react"
import {
  ArrowRight,
  BookOpen,
  Coffee,
  Compass,
  Dice5,
  Focus,
  Gem,
  Headphones,
  Leaf,
  Sparkles,
  Ticket,
  Volume2,
  VolumeX,
} from "lucide-react"
import * as m from "motion/react-m"

import { browserAnalytics } from "@/lib/browser-beta"
import type { AccountAvailability } from "@/lib/backend/config"
import { retreat, scenes, soundscapes, type Scene } from "@/lib/environments"
import { discover, type Discovery } from "@/lib/novelty"
import { DEFAULT_RANGE, drawDuration } from "@/lib/timer"
import { useAmbientPlayback } from "./ambient-playback"
import { Action, LanternMark, SceneImage, sceneColors } from "./primitives"
import { ProgressShowcase } from "./progress-showcase"
import { RouteLink } from "./route-link"

const LandingPricing = lazy(() =>
  import("./landing-details").then(({ LandingPricing }) => ({
    default: LandingPricing,
  }))
)

const steps = [
  {
    icon: Compass,
    title: "Discover",
    copy: "Reveal a mission and see your randomized focus time before you begin.",
  },
  {
    icon: Focus,
    title: "Focus",
    copy: "Work on one task in an illustrated world. Pause when you need to, or try a challenge.",
  },
  {
    icon: Gem,
    title: "Earn",
    copy: "Complete a session to earn XP, find keepsakes, and build Rest Progress.",
  },
  {
    icon: Coffee,
    title: "Rest",
    copy: "Step away anytime. Completed focus earns credits for timed breaks and progress toward a lakeside retreat.",
  },
]

function trackLandingClick(destination: "app" | "focus" | "signup" | "login") {
  browserAnalytics.capture("landing_cta_clicked", { destination })
}

function LandingActions({
  availability,
  hero,
}: {
  availability: AccountAvailability
  hero?: boolean
}) {
  const signup = availability === "signup"
  return (
    <div className="experience-actions">
      {signup && (
        <RouteLink
          id={hero ? "create-account" : undefined}
          primary
          href="/signup"
          onClick={() => trackLandingClick("signup")}
        >
          Create free account <ArrowRight aria-hidden="true" />
        </RouteLink>
      )}
      <RouteLink
        primary={!signup}
        href="/app"
        onClick={() => trackLandingClick("focus")}
      >
        Try as guest
      </RouteLink>
    </div>
  )
}

function MissionDemo({ reduceMotion }: { reduceMotion: boolean }) {
  const [demo, setDemo] = useState<(Discovery & { minutes: number }) | null>(
    null
  )
  const scene = demo?.scene ?? scenes[0]

  function reveal() {
    const discovery = discover({
      lastStarted: demo
        ? { missionId: demo.mission.id, sceneId: demo.scene.id }
        : null,
      preferredSceneId: null,
      recentMissions: [],
      random: Math.random,
    })
    const minutes = drawDuration(DEFAULT_RANGE, Math.random)
    if (minutes !== null) setDemo({ ...discovery, minutes })
  }

  return (
    <div className="public-demo" style={sceneColors(scene)}>
      <div className="public-demo-art">
        <m.div
          key={scene.id}
          className="scene-frame"
          initial={reduceMotion ? false : { opacity: 0.6 }}
          animate={{ opacity: 1 }}
          transition={{ duration: reduceMotion ? 0 : 0.25 }}
        >
          <SceneImage
            scene={scene}
            sizes="(max-width: 47rem) 100vw, 680px"
            loading="eager"
            fetchPriority="high"
          />
        </m.div>
        <span className="public-demo-badge">
          <Compass aria-hidden="true" /> Interactive preview
        </span>
        <div className="public-demo-clock" aria-hidden="true">
          <m.strong
            key={demo?.minutes ?? "range"}
            initial={reduceMotion ? false : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
          >
            {demo?.minutes ?? `${DEFAULT_RANGE.min}–${DEFAULT_RANGE.max}`}
            <small> min</small>
          </m.strong>
          <span>{demo ? "Rolled duration" : "Randomized focus"}</span>
        </div>
      </div>
      <div className="public-demo-controls">
        <div className="public-demo-caption" aria-live="polite">
          <h2>{demo?.mission.name ?? "A mystery mission awaits"}</h2>
          <p>
            {demo
              ? `${scene.name} · ${demo.minutes} minutes`
              : "Roll a duration before you begin."}
          </p>
        </div>
        <Action className="public-demo-action" onClick={reveal}>
          <Dice5 aria-hidden="true" />{" "}
          {demo ? "Reveal another" : "Try a reveal"}
        </Action>
      </div>
    </div>
  )
}

function WorldsShowcase() {
  const [scene, setScene] = useState<Scene>(scenes[0])
  const [playing, setPlaying] = useState(false)
  const track = soundscapes.find(({ id }) => id === scene.suggestedAudio)
  const playback = useAmbientPlayback(playing ? scene.suggestedAudio : null, 30)
  const audible = playing && playback.armed

  function toggleSound() {
    if (audible) setPlaying(false)
    else {
      playback.arm()
      setPlaying(true)
    }
  }

  return (
    <section
      className="public-section world-showcase"
      id="worlds"
      aria-labelledby="world-showcase-title"
    >
      <div className="world-showcase-visual" style={sceneColors(scene)}>
        <SceneImage
          scene={scene}
          sizes="(max-width: 47rem) 100vw, 640px"
          loading="lazy"
        />
        <span className="world-showcase-caption" aria-live="polite">
          {scene.name}
        </span>
      </div>
      <div className="world-showcase-copy">
        <h2 id="world-showcase-title">Find a room for the way you work.</h2>
        <p>
          Wander through a quiet forest, work under a moonlit sky, or find a
          place in the clouds. Every world has a soundscape you can play or
          leave quiet.
        </p>
        <div
          className="world-showcase-options"
          role="group"
          aria-label="Preview an illustrated world"
        >
          {scenes.map((item) => (
            <Action
              key={item.id}
              aria-pressed={item.id === scene.id}
              onClick={() => setScene(item)}
            >
              {item.name}
            </Action>
          ))}
        </div>
        <div className="world-showcase-audio">
          <span className="experience-icon">
            <Headphones aria-hidden="true" />
          </span>
          <div>
            <strong>{track?.name}</strong>
            <p>Ambient sound preview</p>
          </div>
          <Action onClick={toggleSound}>
            {audible ? (
              <VolumeX aria-hidden="true" />
            ) : (
              <Volume2 aria-hidden="true" />
            )}
            {audible ? "Stop preview" : "Play preview"}
          </Action>
        </div>
        {playback.unavailable && (
          <p role="status">Sound is unavailable in this browser right now.</p>
        )}
      </div>
    </section>
  )
}

export default function PublicLanding({
  availability,
  reduceMotion,
  Pricing = LandingPricing,
}: {
  availability: AccountAvailability
  reduceMotion: boolean
  Pricing?:
    typeof import("./landing-details").LandingPricing | typeof LandingPricing
}) {
  return (
    <>
      <header className="experience-header public-header">
        <div className="experience-shell experience-header-inner">
          <RouteLink className="experience-brand" href="/">
            <span>
              <LanternMark />
            </span>{" "}
            Flodoro
          </RouteLink>
          <nav aria-label="Explore Flodoro" className="public-nav">
            <a href="#how-it-works">How it works</a>
            <a href="#worlds">Worlds</a>
            <a href="#progress">Progress</a>
          </nav>
          <div className="public-header-actions">
            {availability !== "guest" ? (
              <RouteLink
                className="public-sign-in"
                href="/login"
                onClick={() => trackLandingClick("login")}
              >
                Sign in
              </RouteLink>
            ) : (
              <RouteLink href="/app" onClick={() => trackLandingClick("app")}>
                Open App
              </RouteLink>
            )}
            {availability === "signup" && (
              <RouteLink
                primary
                href="/signup"
                onClick={() => trackLandingClick("signup")}
              >
                Create free account
              </RouteLink>
            )}
          </div>
        </div>
      </header>
      <main
        id="main-content"
        className="experience-shell public-main"
        tabIndex={-1}
      >
        <section className="public-hero" aria-labelledby="public-title">
          <div className="public-hero-copy">
            <span className="eyebrow">
              <Leaf aria-hidden="true" /> A little room to focus
            </span>
            <h1 id="public-title">
              What if focusing was <em>actually fun?</em>
            </h1>
            <p>
              Flodoro is a free, gamified focus timer that rolls a session
              length for you. Discover a mystery mission, settle into an
              illustrated world, and earn rewards when you finish.
            </p>
            <LandingActions availability={availability} hero />
            <p className="public-hero-note">
              {availability === "signup"
                ? "Save your progress. Keep your rewards. Find your focus style."
                : "The timer is free to try. Progress is saved on this device."}
            </p>
          </div>
          <Suspense fallback={null}>
            <MissionDemo reduceMotion={reduceMotion} />
          </Suspense>
        </section>

        <section
          className="public-section public-problem"
          aria-labelledby="routine-title"
        >
          <span className="experience-icon">
            <Dice5 aria-hidden="true" />
          </span>
          <h2 id="routine-title">Same timer. Same routine. Hard to start.</h2>
          <p>
            Deciding how long to work can be another thing to do. Flodoro gives
            you one small adventure to begin with. You see the time, choose when
            to start, and take it one mission at a time.
          </p>
        </section>

        <section
          className="public-section public-how"
          id="how-it-works"
          aria-labelledby="how-title"
        >
          <h2 id="how-title">From mystery mission to a well-earned rest.</h2>
          <ol className="public-steps">
            {steps.map(({ icon: Icon, title, copy }) => (
              <li key={title}>
                <span className="experience-icon">
                  <Icon aria-hidden="true" />
                </span>
                <h3>{title}</h3>
                <p>{copy}</p>
              </li>
            ))}
          </ol>
        </section>

        <ProgressShowcase
          availability={availability}
          reduceMotion={reduceMotion}
          onJoin={() => trackLandingClick("signup")}
        />

        <Suspense fallback={null}>
          <WorldsShowcase />
        </Suspense>

        <section
          className="public-section public-rewards"
          aria-labelledby="rewards-title"
        >
          <div className="public-rewards-art" style={sceneColors(retreat)}>
            <SceneImage
              scene={retreat}
              sizes="(max-width: 47rem) 100vw, 580px"
              loading="lazy"
            />
            <span className="world-showcase-caption">
              <Ticket aria-hidden="true" /> Lakeside Retreat
            </span>
          </div>
          <div className="public-rewards-copy">
            <h2 id="rewards-title">Little wins you can keep.</h2>
            <p>
              Completed focus sessions earn XP and Rest Progress. Collect
              keepsakes in your field journal and unlock a 20-minute Special
              Rest at the Lakeside Retreat.
            </p>
            <p>
              {availability === "guest"
                ? "Guest progress is saved on this device."
                : "A free account keeps your XP, keepsakes and focus history with you across devices."}{" "}
              You can step away anytime.
            </p>
          </div>
        </section>

        <section
          className="public-section public-access"
          aria-labelledby="access-title"
        >
          <span className="experience-icon">
            <BookOpen aria-hidden="true" />
          </span>
          <div>
            <h2 id="access-title">Room for distracted minds.</h2>
            <p>
              Built with easily distracted minds in mind, including people with
              ADHD. Choose a custom range, use the app by keyboard, reduce
              motion, or switch off the sound. Leave a session early whenever
              you need to.
            </p>
          </div>
        </section>

        <Suspense fallback={null}>
          <Pricing
            availability={availability}
            onOpenTimer={() => trackLandingClick("focus")}
            onJoin={() =>
              trackLandingClick(availability === "signup" ? "signup" : "login")
            }
          />
        </Suspense>
        <section
          className="public-section public-final"
          aria-labelledby="public-final-title"
        >
          <span className="experience-icon">
            <Sparkles aria-hidden="true" />
          </span>
          <h2 id="public-final-title">Your first little adventure awaits.</h2>
          <LandingActions availability={availability} />
        </section>
      </main>
    </>
  )
}
