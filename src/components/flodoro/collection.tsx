import {
  BookOpen,
  CalendarDays,
  Check,
  Clock,
  Lock,
  Settings2,
} from "lucide-react"

import { DialogTrigger } from "@/components/ui/dialog"
import { Action, KeepsakeSeal, LevelBadge, Meter } from "./primitives"
import { keepsakes, type Keepsake, type ProfilePreview } from "./preview"

export function Collection({
  profile,
  equipped,
  equip,
  reduceMotion,
}: {
  profile: ProfilePreview
  equipped: Keepsake["id"] | null
  equip: (id: Keepsake["id"] | null) => void
  reduceMotion: boolean
}) {
  const nextLevel = profile.level + 1

  return (
    <>
      <div className="lobby-intro">
        <div>
          <span className="eyebrow">
            <BookOpen aria-hidden="true" /> Collection
          </span>
          <h1 tabIndex={-1}>The field journal.</h1>
          <p>Your keepsakes and the focus sessions behind them.</p>
        </div>
        <DialogTrigger render={<Action className="collection-settings" />}>
          <Settings2 aria-hidden="true" /> Preferences
        </DialogTrigger>
      </div>
      <div className="journal">
        <section className="journal-profile" aria-label="Level and XP">
          <LevelBadge level={profile.level} xp={profile.xp} />
          <div className="journal-level">
            <div>
              <strong>Journey to Level {nextLevel}</strong>
              <span>{profile.levelXp} / 30 XP</span>
            </div>
            <Meter
              label={"XP toward Level " + nextLevel}
              value={profile.levelXp}
              max={30}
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
              {profile.unlocked.length} of {keepsakes.length} collected
            </span>
          </div>
          <ul className="keepsake-list">
            {keepsakes.map((item) => {
              const locked = !profile.unlocked.includes(item.id)
              const selected = equipped === item.id
              return (
                <li key={item.id}>
                  <KeepsakeSeal keepsake={item} locked={locked} />
                  <h3>{item.name}</h3>
                  {locked ? (
                    <span className="keepsake-locked">
                      <Lock aria-hidden="true" /> Unlocks at {item.threshold} XP
                    </span>
                  ) : (
                    <Action
                      className="keepsake-action"
                      aria-pressed={selected}
                      aria-label={(selected ? "Remove " : "Equip ") + item.name}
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
            <span>Sample activity</span>
          </div>
          <dl>
            <div>
              <CalendarDays aria-hidden="true" />
              <dt>Completed sessions</dt>
              <dd>{profile.sessions}</dd>
            </div>
            <div>
              <Clock aria-hidden="true" />
              <dt>Time in focus</dt>
              <dd>{profile.minutes} min</dd>
            </div>
          </dl>
        </section>
      </div>
    </>
  )
}
