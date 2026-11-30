import { useRef, useState } from "react"
import { AlertDialog } from "@base-ui/react/alert-dialog"
import { Switch } from "@/components/ui/switch"
import { Input } from "@/components/ui/input"
import { scenes } from "@/lib/novelty"
import { soundscapes } from "@/lib/environments"
import { restoreAmbient } from "@/lib/ambient"
import { MOTION_PREFERENCES, THEMES, type Settings } from "@/lib/settings"
import {
  BREAK_MINUTES,
  MAX_FOCUS_RANGE_MINUTES,
  isBreakMinutes,
  isPauseMode,
  validateRange,
  workRange,
  type DurationRange,
  type PauseMode,
  type TimerPreferences,
} from "@/lib/timer"
import {
  notificationPermission,
  requestNotifications,
} from "@/lib/session-alerts"
import { Action } from "./primitives"

function PreferenceSwitch({
  id,
  label,
  description,
  checked,
  onChange,
}: {
  id: string
  label: string
  description: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <div className="motion-option">
      <div>
        <label id={id + "-label"} htmlFor={id}>
          {label}
        </label>
        <p id={id + "-hint"}>{description}</p>
      </div>
      <Switch
        id={id}
        aria-labelledby={id + "-label"}
        aria-describedby={id + "-hint"}
        checked={checked}
        onCheckedChange={onChange}
      />
    </div>
  )
}

function TimerSettings({
  preferences,
  saveRange,
  setMode,
  locked,
}: {
  preferences: TimerPreferences
  saveRange: (range: DurationRange | null) => void
  setMode: (mode: PauseMode) => void
  locked: boolean
}) {
  const [draft, setDraft] = useState<{ min: string; max: string } | null>(null)
  const range = workRange(preferences)
  const candidate = draft && { min: Number(draft.min), max: Number(draft.max) }
  const validation = candidate && validateRange(candidate)
  const error = validation && "error" in validation ? validation.error : null
  return (
    <div className="preference-stack">
      <label htmlFor="settings-pause">Pause policy</label>
      <select
        id="settings-pause"
        disabled={locked}
        value={preferences.mode}
        onChange={(event) => {
          if (isPauseMode(event.target.value)) setMode(event.target.value)
        }}
      >
        <option value="pausable">Pausable</option>
        <option value="unpausable">Unpausable</option>
      </select>
      <p>
        {range.min === range.max
          ? `Your custom range has one possible duration of ${range.min} minutes.`
          : `Focus time is randomized from ${range.min}–${range.max} minutes (${preferences.customRange ? "custom" : "default"}).`}
      </p>
      {locked ? (
        <p>Range and pause policy can be edited from the lobby.</p>
      ) : (
        <div className="range-actions">
          {!draft && (
            <Action
              onClick={() =>
                setDraft({ min: String(range.min), max: String(range.max) })
              }
            >
              Edit custom range
            </Action>
          )}
          {preferences.customRange && (
            <Action
              onClick={() => {
                saveRange(null)
                setDraft(null)
              }}
            >
              Use default range
            </Action>
          )}
        </div>
      )}
      {draft && !locked && (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            if (!candidate || error) return
            saveRange(candidate)
            setDraft(null)
          }}
        >
          <div className="range-grid">
            <label htmlFor="settings-min">
              Minimum (min)
              <Input
                id="settings-min"
                className="fd-input"
                type="number"
                min="1"
                max={MAX_FOCUS_RANGE_MINUTES}
                step="1"
                value={draft.min}
                aria-describedby="settings-range-hint"
                aria-invalid={!!error}
                onChange={(event) =>
                  setDraft({ ...draft, min: event.target.value })
                }
              />
            </label>
            <label htmlFor="settings-max">
              Maximum (min)
              <Input
                id="settings-max"
                className="fd-input"
                type="number"
                min="1"
                max={MAX_FOCUS_RANGE_MINUTES}
                step="1"
                value={draft.max}
                aria-describedby="settings-range-hint"
                aria-invalid={!!error}
                onChange={(event) =>
                  setDraft({ ...draft, max: event.target.value })
                }
              />
            </label>
          </div>
          <p
            id="settings-range-hint"
            className={error ? "field-error" : "field-help"}
            aria-live="polite"
          >
            {error ??
              `Use whole minutes from 1 to ${MAX_FOCUS_RANGE_MINUTES}. Equal bounds give one possible duration.`}
          </p>
          <div className="range-actions">
            <Action primary type="submit" disabled={!!error}>
              Save range
            </Action>
            <Action onClick={() => setDraft(null)}>Cancel</Action>
          </div>
        </form>
      )}
    </div>
  )
}

function ClearLocalData({ clear }: { clear: () => void }) {
  const cancel = useRef<HTMLButtonElement>(null)
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger render={<Action className="clear-local" />}>
        Clear local data
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fd-scrim" />
        <AlertDialog.Popup className="fd-dialog fd-alert" initialFocus={cancel}>
          <AlertDialog.Title>
            Clear Flodoro data on this device?
          </AlertDialog.Title>
          <AlertDialog.Description>
            This ends any active session and resets settings, XP, keepsakes,
            Rest Progress, tokens, and focus history. This can’t be undone.
          </AlertDialog.Description>
          <div className="dialog-actions">
            <AlertDialog.Close ref={cancel} render={<Action primary />}>
              Keep my data
            </AlertDialog.Close>
            <AlertDialog.Close
              render={<Action className="clear-local" />}
              onClick={clear}
            >
              Clear data
            </AlertDialog.Close>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}

export default function Preferences({
  settings,
  updateSettings,
  timerPreferences,
  timerLocked,
  saveRange,
  setMode,
  clearData,
  analyticsAvailable,
  questionnaireUrl,
}: {
  settings: Settings
  updateSettings: (changes: Partial<Settings>) => void
  timerPreferences: TimerPreferences
  timerLocked: boolean
  saveRange: (range: DurationRange | null) => void
  setMode: (mode: PauseMode) => void
  clearData: () => void
  analyticsAvailable: boolean
  questionnaireUrl: string | null
}) {
  const [permission, setPermission] = useState(notificationPermission)
  const [requesting, setRequesting] = useState(false)
  async function toggleNotifications(enabled: boolean) {
    if (!enabled) {
      updateSettings({ notifications: false })
      return
    }
    if (requesting) return
    setRequesting(true)
    const next = await requestNotifications()
    setPermission(next)
    setRequesting(false)
    if (next === "granted") updateSettings({ notifications: true })
  }

  return (
    <div className="preference-stack">
      <fieldset>
        <legend>Appearance</legend>
        <div className="theme-options">
          {THEMES.map((option) => (
            <label
              key={option}
              data-selected={settings.theme === option}
              className="capitalize"
            >
              <input
                type="radio"
                name="theme"
                value={option}
                checked={settings.theme === option}
                onChange={() => updateSettings({ theme: option })}
              />
              {option}
            </label>
          ))}
        </div>
      </fieldset>
      <label htmlFor="preferred-scene">Preferred environment</label>
      <select
        id="preferred-scene"
        value={settings.preferredSceneId ?? ""}
        onChange={(event) =>
          updateSettings({ preferredSceneId: event.target.value || null })
        }
      >
        <option value="">Surprise me</option>
        {scenes.map((scene) => (
          <option key={scene.id} value={scene.id}>
            {scene.name}
          </option>
        ))}
      </select>
      <PreferenceSwitch
        id="quiet-mode"
        label="Quiet mode"
        description="Open missions instantly, keep scenes still, and mute completion alerts."
        checked={settings.quietMode}
        onChange={(quietMode) => updateSettings({ quietMode })}
      />
      <label htmlFor="motion-preference">Motion</label>
      <select
        id="motion-preference"
        value={settings.motion}
        onChange={(event) => {
          const motion = MOTION_PREFERENCES.find(
            (option) => option === event.target.value
          )
          if (motion) updateSettings({ motion })
        }}
      >
        <option value="system">Follow system</option>
        <option value="reduce">Reduce motion</option>
        <option value="full">Allow motion</option>
      </select>
      <PreferenceSwitch
        id="animate-reveal"
        label="Animate mission reveals"
        description="Show the seal opening when motion is allowed."
        checked={settings.animateReveal}
        onChange={(animateReveal) => updateSettings({ animateReveal })}
      />
      <PreferenceSwitch
        id="direct-choice"
        label="Choose missions directly"
        description="Prepare your mission without a surprise reveal. Focus time still rolls."
        checked={settings.directChoice}
        onChange={(directChoice) => updateSettings({ directChoice })}
      />
      <details className="settings-section">
        <summary>Timer and breaks</summary>
        <TimerSettings
          preferences={timerPreferences}
          saveRange={saveRange}
          setMode={setMode}
          locked={timerLocked}
        />
        <label htmlFor="preferred-break">Preferred break</label>
        <select
          id="preferred-break"
          value={settings.breakMinutes}
          onChange={(event) => {
            const breakMinutes = Number(event.target.value)
            if (isBreakMinutes(breakMinutes)) updateSettings({ breakMinutes })
          }}
        >
          {BREAK_MINUTES.map((minutes) => (
            <option key={minutes} value={minutes}>
              {minutes} minutes
            </option>
          ))}
        </select>
      </details>
      <details className="settings-section">
        <summary>Completion alerts</summary>
        <PreferenceSwitch
          id="completion-sound"
          label="Completion sound"
          description="Play a short chime when a timer finishes."
          checked={settings.sound}
          onChange={(sound) => updateSettings({ sound })}
        />
        <label htmlFor="completion-volume">Sound volume</label>
        <select
          id="completion-volume"
          value={settings.volume}
          onChange={(event) =>
            updateSettings({ volume: Number(event.target.value) })
          }
        >
          {[...new Set([0, 25, 50, 75, 100, settings.volume])]
            .sort((a, b) => a - b)
            .map((volume) => (
              <option key={volume} value={volume}>
                {volume}%
              </option>
            ))}
        </select>
        <PreferenceSwitch
          id="completion-notifications"
          label="Browser notifications"
          description="Show a timer completion notification while Flodoro is open."
          checked={settings.notifications}
          onChange={(enabled) => {
            void toggleNotifications(enabled)
          }}
        />
        <p role="status">
          {requesting
            ? "Waiting for browser permission."
            : permission === "denied"
              ? "Notifications are blocked in your browser’s site settings."
              : permission === "unavailable"
                ? "This browser does not offer notifications here."
                : ""}
        </p>
      </details>
      <details className="settings-section">
        <summary>Ambient sound</summary>
        <PreferenceSwitch
          id="ambient-enabled"
          label="Play ambient sound"
          description="Play during an active timer after you interact. Quiet mode keeps it silent."
          checked={settings.ambient.enabled}
          onChange={(enabled) =>
            updateSettings({ ambient: { ...settings.ambient, enabled } })
          }
        />
        <label htmlFor="soundscape">Soundscape</label>
        <select
          id="soundscape"
          value={settings.ambient.selection}
          onChange={(event) =>
            updateSettings({
              ambient: restoreAmbient({
                ...settings.ambient,
                selection: event.target.value,
              }),
            })
          }
        >
          <option value="theme">Follow environment</option>
          <option value="silence">Silence</option>
          {soundscapes.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <label htmlFor="ambient-volume">
          Ambient volume · {settings.ambient.volume}%
        </label>
        <input
          id="ambient-volume"
          type="range"
          min={0}
          max={100}
          step={1}
          className="ambient-volume"
          value={settings.ambient.volume}
          onChange={(event) =>
            updateSettings({
              ambient: {
                ...settings.ambient,
                volume: Number(event.target.value),
              },
            })
          }
          aria-valuetext={`${settings.ambient.volume}%`}
        />
        <Action
          onClick={() =>
            updateSettings({
              ambient: { ...settings.ambient, muted: !settings.ambient.muted },
            })
          }
          aria-pressed={settings.ambient.muted}
        >
          Mute ambience
        </Action>
      </details>
      {questionnaireUrl && (
        <details className="settings-section">
          <summary>Discover Your Focus Style</summary>
          <p>
            Help us understand how people like to focus. Your answers won&apos;t
            change your timer yet.
          </p>
          <p>
            Participation is optional. The external form provider handles your
            answers for product research.
          </p>
          <a
            className="beta-link"
            href={questionnaireUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open questionnaire (new tab)
          </a>
        </details>
      )}
      {analyticsAvailable && (
        <details className="settings-section">
          <summary>Privacy</summary>
          <PreferenceSwitch
            id="optional-analytics"
            label="Optional analytics"
            description="Share basic timer and mission activity with PostHog. Task text stays in this browser. Turn this off to stop future sharing."
            checked={settings.analyticsConsent === "granted"}
            onChange={(enabled) =>
              updateSettings({
                analyticsConsent: enabled ? "granted" : "declined",
              })
            }
          />
        </details>
      )}
      <details className="settings-section">
        <summary>Local data</summary>
        <p>
          Progress is stored in this browser. It does not sync to your other
          browsers or devices.
        </p>
        <ClearLocalData clear={clearData} />
      </details>
    </div>
  )
}
