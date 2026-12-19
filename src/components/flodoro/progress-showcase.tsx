import { ArrowRight, BookOpen, Lock, Ticket } from "lucide-react"

import type { AccountAvailability } from "@/lib/backend/config"
import { restAward, SPECIAL_REST } from "@/lib/rest"
import {
  awardRestCredits,
  initialRestCredits,
  restCreditCost,
} from "@/lib/rest-credits"
import { keepsakes, restoreProgression, totalXp } from "@/lib/rewards"
import { JournalLevel, WeeklyFocus } from "./journal-progress"
import { KeepsakeSeal, Meter } from "./primitives"
import { RouteLink } from "./route-link"

const sampleDays = [
  ["Mon", 25],
  ["Tue", 0],
  ["Wed", 36],
  ["Thu", 0],
  ["Fri", 48],
  ["Sat", 0],
  ["Sun", 44],
] as const
const sampleMinutes = [
  49,
  53,
  ...sampleDays.map(([, minutes]) => minutes),
].filter(Boolean)
const sample = restoreProgression({
  completedSessions: sampleMinutes.length,
  focusMinutes: sampleMinutes.reduce((total, minutes) => total + minutes, 0),
})
const sampleXp = totalXp(sample)
const credits =
  awardRestCredits(initialRestCredits, sample.focusMinutes).credits.balance -
  5 * restCreditCost(15)
const retreat = restAward(0, sample.focusMinutes)
const days = sampleDays.map(([label, minutes]) => ({
  key: label,
  label,
  minutes,
}))

export function ProgressShowcase({
  availability,
  reduceMotion,
  onJoin,
}: {
  availability: AccountAvailability
  reduceMotion: boolean
  onJoin: () => void
}) {
  return (
    <section
      className="public-section progress-showcase"
      id="progress"
      aria-labelledby="progress-showcase-title"
    >
      <div className="progress-showcase-intro">
        <h2 id="progress-showcase-title">See your little wins add up.</h2>
        <p>
          Every focus session builds something. Track your focused time, collect
          keepsakes and watch your progress grow.
        </p>
      </div>
      <div className="showcase-journal">
        <div className="showcase-journal-heading">
          <h3>
            <BookOpen aria-hidden="true" /> The field journal
          </h3>
          <span>Sample progress</span>
        </div>
        <div className="showcase-journal-body">
          <div className="showcase-progress-main">
            <JournalLevel
              xp={sampleXp}
              reduceMotion={reduceMotion}
              animateOnView
            />
            <dl className="showcase-totals">
              <div>
                <dt>Lifetime focus</dt>
                <dd>
                  {sample.focusMinutes} <small>min</small>
                </dd>
              </div>
              <div>
                <dt>Completed sessions</dt>
                <dd>{sample.completedSessions}</dd>
              </div>
            </dl>
            <WeeklyFocus days={days} animateOnView={!reduceMotion} />
          </div>
          <div className="showcase-progress-collection">
            <div className="showcase-keepsake-heading">
              <h3>Keepsakes</h3>
              <span>
                {sample.unlockedIds.length} of {keepsakes.length} collected
              </span>
            </div>
            <ul className="showcase-keepsakes">
              {keepsakes.map((item) => {
                const locked = !sample.unlockedIds.includes(item.id)
                return (
                  <li key={item.id}>
                    <KeepsakeSeal keepsake={item} locked={locked} />
                    <span>
                      {item.name}
                      {locked && <Lock aria-label="Locked" />}
                    </span>
                  </li>
                )
              })}
            </ul>
            <dl className="showcase-rest">
              <div>
                <dt>Rest Credits</dt>
                <dd>{credits} RC</dd>
              </div>
              <div>
                <dt>Special Retreat</dt>
                <dd>
                  <Ticket aria-hidden="true" /> {retreat.tokens - 1} token saved
                </dd>
              </div>
            </dl>
            <Meter
              label="Points toward a Special Retreat"
              value={retreat.points}
              max={SPECIAL_REST.pointsPerToken}
              from={0}
              reduceMotion={reduceMotion}
              animateOnView
            />
            <span className="showcase-retreat-points">
              {retreat.points} / {SPECIAL_REST.pointsPerToken} points
            </span>
          </div>
        </div>
      </div>
      {availability === "signup" && (
        <div className="progress-showcase-action">
          <RouteLink primary href="/signup" onClick={onJoin}>
            Start building your progress <ArrowRight aria-hidden="true" />
          </RouteLink>
          <p>Free account. Your progress, wherever you focus.</p>
        </div>
      )}
    </section>
  )
}
