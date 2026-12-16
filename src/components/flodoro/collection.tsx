import { CalendarDays, Check, Clock, Lock, Settings2 } from "lucide-react"

import { DialogTrigger } from "@/components/ui/dialog"
import type { FocusHistoryEntry } from "@/lib/history"
import { missionFor } from "@/lib/novelty"
import { progressDays } from "@/lib/progress-days"
import type { RestBalance } from "@/lib/rest"
import {
  BASE_FOCUS_XP,
  XP_PER_FOCUS_MINUTE,
  keepsakes,
  levelProgress,
  totalXp,
  unlockDescription,
  type KeepsakeId,
  type Progression,
} from "@/lib/rewards"
import { Action, KeepsakeSeal, LevelBadge, Meter } from "./primitives"

export default function Collection({
  profile,
  history,
  credits,
  rest,
  days,
  archive,
  equip,
  reduceMotion,
}: {
  profile: Progression
  history: readonly FocusHistoryEntry[]
  archive?: {
    older: readonly FocusHistoryEntry[]
    moreHistory: boolean
    loadingHistory: boolean
    historyError: string
    loadOlder: () => void
  }
  credits: number
  rest: RestBalance
  days?: Record<string, unknown>
  equip: (id: KeepsakeId | null) => void
  reduceMotion: boolean
}) {
  const xp = totalXp(profile)
  const { level, earned, required } = levelProgress(xp)
  const nextLevel = level + 1
  const activity = progressDays(history, days)
  const recent = new Set(history.map(({ id }) => id))
  const entries = [
    ...history,
    ...(archive?.older ?? []).filter(({ id }) => !recent.has(id)),
  ]
  const peak = Math.max(1, ...activity.days.map((day) => day.minutes))

  return (
    <>
      <div className="progress-intro">
        <div>
          <h1 tabIndex={-1}>The field journal.</h1>
          <p>Your keepsakes and the focus sessions behind them.</p>
        </div>
        <DialogTrigger render={<Action className="collection-settings" />}>
          <Settings2 aria-hidden="true" /> Preferences
        </DialogTrigger>
      </div>
      <div className="journal">
        <section className="journal-profile" aria-label="Level and XP">
          <LevelBadge xp={xp} />
          <div className="journal-level">
            <div>
              <strong>Journey to Level {nextLevel}</strong>
              <span>
                {earned.toLocaleString()} / {required.toLocaleString()} XP
              </span>
            </div>
            <Meter
              label={"XP toward Level " + nextLevel}
              value={earned}
              max={required}
              from={0}
              reduceMotion={reduceMotion}
            />
          </div>
        </section>
        <section
          className="journal-keepsakes"
          aria-labelledby="keepsakes-heading"
        >
          <div className="section-heading">
            <h2 id="keepsakes-heading">Keepsakes</h2>
            <span>
              {profile.unlockedIds.length} of {keepsakes.length} collected
            </span>
          </div>
          <ul className="keepsake-list">
            {keepsakes.map((item) => {
              const locked = !profile.unlockedIds.includes(item.id)
              const selected = profile.equippedId === item.id
              return (
                <li key={item.id}>
                  <KeepsakeSeal keepsake={item} locked={locked} />
                  <h3>{item.name}</h3>
                  {locked ? (
                    <span className="keepsake-locked">
                      <Lock aria-hidden="true" /> {unlockDescription(item)}
                    </span>
                  ) : (
                    <Action
                      className="keepsake-action"
                      aria-pressed={selected}
                      aria-label={"Equip " + item.name}
                      onClick={() => equip(selected ? null : item.id)}
                    >
                      {selected && <Check aria-hidden="true" />}{" "}
                      {selected ? "Equipped" : "Equip"}
                    </Action>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
        <section className="journal-history" aria-labelledby="session-summary">
          <div className="section-heading">
            <h2 id="session-summary">Session summary</h2>
          </div>
          <dl>
            <div>
              <dt>Today</dt>
              <dd>{activity.today.toLocaleString()} min</dd>
            </div>
            <div>
              <dt>This week</dt>
              <dd>{activity.week.toLocaleString()} min</dd>
            </div>
            <div>
              <CalendarDays aria-hidden="true" />
              <dt>Completed sessions</dt>
              <dd>{profile.completedSessions.toLocaleString()}</dd>
            </div>
            <div>
              <Clock aria-hidden="true" />
              <dt>Lifetime focus time</dt>
              <dd>{profile.focusMinutes.toLocaleString()} min</dd>
            </div>
            <div>
              <dt>Rest Credits</dt>
              <dd>{credits.toLocaleString()} RC</dd>
            </div>
            <div>
              <dt>Special Retreat</dt>
              <dd>
                {rest.points}/100 · {rest.tokens}{" "}
                {rest.tokens === 1 ? "token" : "tokens"}
              </dd>
            </div>
          </dl>
          <h3 className="progress-days-heading">Last seven days</h3>
          <ul className="progress-days">
            {activity.days.map((day) => (
              <li key={day.key}>
                <span>{day.label}</span>
                <meter
                  aria-label={day.label + " completed focus minutes"}
                  value={day.minutes}
                  min={0}
                  max={peak}
                />
                <span>{day.minutes} min</span>
              </li>
            ))}
          </ul>
          <p className="journal-xp-rule">
            Daily activity uses dated sessions. Imported lifetime totals may
            include earlier sessions outside this history.
          </p>
          <p className="journal-xp-rule">
            Earn {BASE_FOCUS_XP} XP plus {XP_PER_FOCUS_MINUTE} XP per minute
            when you complete a focus session.
          </p>
          {history.length > 0 ? (
            <details className="settings-section recent-focus">
              <summary>Recent sessions</summary>
              <ul>
                {entries.map((entry) => (
                  <li key={entry.id}>
                    <strong>
                      {entry.kind === "retreat"
                        ? "Special Retreat"
                        : entry.kind === "break"
                          ? "Timed break"
                          : missionFor(entry.missionId).name}
                    </strong>
                    <span>
                      {entry.outcome === "elapsed"
                        ? "Completed"
                        : "Ended early"}{" "}
                      · {entry.minutes} min planned
                      {entry.source === "legacy" && " · Guest import"}
                      {entry.actualMs !== undefined &&
                        ` · ${Math.floor(entry.actualMs / 60000)}m ${Math.floor(entry.actualMs / 1000) % 60}s active`}
                    </span>
                    <time dateTime={new Date(entry.finishedAt).toISOString()}>
                      {new Date(entry.finishedAt).toLocaleDateString(
                        undefined,
                        { month: "short", day: "numeric", year: "numeric" }
                      )}
                    </time>
                  </li>
                ))}
              </ul>
              {archive?.moreHistory && (
                <Action
                  disabled={archive.loadingHistory}
                  onClick={archive.loadOlder}
                >
                  {archive.loadingHistory ? "Loading…" : "Load older sessions"}
                </Action>
              )}
              {archive?.historyError && (
                <p role="status">{archive.historyError}</p>
              )}
            </details>
          ) : (
            <p className="journal-xp-rule">
              Your completed and ended focus sessions will appear here.
            </p>
          )}
        </section>
      </div>
    </>
  )
}
