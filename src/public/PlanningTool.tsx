import { useState, type FormEvent } from "react"
import { BookOpen, Coffee, Copy, Printer } from "lucide-react"
import { Action } from "@/components/flodoro/primitives"
import {
  calculatePomodoros,
  generateStudySchedule,
  MAX_PLAN_MINUTES,
  scheduleText,
  timeline,
} from "./planning"
import { NumberField, useToolReady } from "./ToolForm"
import { capturePublic, toolInteraction } from "./telemetry"

const studyDefault = generateStudySchedule(
  90,
  3,
  { min: 20, max: 25 },
  5,
  () => 0
)!
const calculatorDefault = calculatePomodoros(90, 25, 5, 0, 15)!

export function PlanningTool({ study }: { study: boolean }) {
  const route = study ? "schedule" : "calculator"
  const interactive = useToolReady()
  const [plan, setPlan] = useState(study ? studyDefault : calculatorDefault)
  const [error, setError] = useState(false)
  const [feedback, setFeedback] = useState("")
  const [exportOpen, setExportOpen] = useState(false)
  const [generation, setGeneration] = useState(0)
  const [longEvery, setLongEvery] = useState("0")

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const number = (name: string) => Number(form.get(name))
    const total = number("total")
    const rest = number("rest")
    const next = study
      ? generateStudySchedule(
          total,
          number("subjects"),
          { min: number("min"), max: number("max") },
          rest,
          Math.random,
          generation % Math.max(1, number("subjects"))
        )
      : calculatePomodoros(
          total,
          number("focus"),
          rest,
          number("every"),
          number("long")
        )
    setError(!next)
    setFeedback("")
    if (next) {
      setPlan(next)
      toolInteraction(route, study ? "generate_schedule" : "calculate")
      if (study) capturePublic(route, "study_schedule_generated")
      setGeneration(generation + 1)
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(scheduleText(plan))
      toolInteraction(route, "copy_schedule")
      capturePublic(route, "schedule_copied")
      setFeedback("Schedule copied.")
    } catch {
      setExportOpen(true)
      setFeedback("Select the schedule text below to copy it manually.")
    }
  }

  return (
    <section
      className="tool-plan-board"
      aria-label={study ? "Study schedule tool" : "Pomodoro calculator"}
    >
      <form className="tool-controls" onSubmit={submit}>
        <h2>{study ? "Plan your study window" : "Set your time budget"}</h2>
        <fieldset disabled={!interactive}>
          <legend className="sr-only">Schedule inputs</legend>
          <NumberField
            name="total"
            label="Available minutes"
            min={1}
            max={MAX_PLAN_MINUTES}
            defaultValue={90}
          />
          {study ? (
            <>
              <NumberField
                name="subjects"
                label="Subjects or tasks"
                min={1}
                max={12}
                defaultValue={3}
              />
              <div className="tool-fields">
                <NumberField
                  name="min"
                  label="Minimum focus minutes"
                  min={1}
                  max={240}
                  defaultValue={20}
                />
                <NumberField
                  name="max"
                  label="Maximum focus minutes"
                  min={1}
                  max={240}
                  defaultValue={25}
                />
              </div>
            </>
          ) : (
            <NumberField
              name="focus"
              label="Focus minutes"
              min={1}
              max={240}
              defaultValue={25}
            />
          )}
          <NumberField
            name="rest"
            label="Break minutes"
            min={0}
            max={60}
            defaultValue={5}
          />
          {!study && (
            <details>
              <summary>Long break settings</summary>
              <div className="tool-fields">
                <NumberField
                  name="every"
                  label="Long break every (sessions)"
                  min={0}
                  max={12}
                  value={longEvery}
                  onChange={(event) => setLongEvery(event.target.value)}
                />
                <NumberField
                  name="long"
                  label="Long break minutes"
                  min={1}
                  max={120}
                  defaultValue={15}
                  disabled={Number(longEvery) === 0}
                />
              </div>
            </details>
          )}
        </fieldset>
        {error && (
          <p className="tool-error" role="alert">
            Check the minute bounds and make sure the maximum focus length is at
            least the minimum.
          </p>
        )}
        <div className="tool-actions">
          <Action primary type="submit" disabled={!interactive}>
            {study
              ? generation
                ? "Regenerate schedule"
                : "Generate schedule"
              : "Calculate schedule"}
          </Action>
        </div>
      </form>
      <section className="tool-results" aria-label="Schedule result">
        <div className="tool-result-head">
          <h2>{generation ? "Your schedule" : "Example schedule"}</h2>
          {study && (
            <div className="tool-actions">
              <Action disabled={!interactive} onClick={() => void copy()}>
                <Copy aria-hidden="true" /> Copy
              </Action>
              <Action
                disabled={!interactive}
                onClick={() => {
                  toolInteraction(route, "print_schedule")
                  window.print()
                }}
              >
                <Printer aria-hidden="true" /> Print
              </Action>
            </div>
          )}
        </div>
        <dl className="tool-totals" aria-live="polite">
          <div>
            <dt>Focus blocks</dt>
            <dd>{plan.sessions}</dd>
          </div>
          <div>
            <dt>Focus</dt>
            <dd>{plan.focusMinutes} min</dd>
          </div>
          <div>
            <dt>Breaks</dt>
            <dd>{plan.breakMinutes} min</dd>
          </div>
          <div>
            <dt>Spare</dt>
            <dd>{plan.remaining} min</dd>
          </div>
        </dl>
        {plan.blocks.length ? (
          <ol className="tool-timeline">
            {timeline(plan.blocks).map((block) => {
              const Icon = block.kind === "focus" ? BookOpen : Coffee
              return (
                <li key={block.start} data-kind={block.kind}>
                  <Icon aria-hidden="true" />
                  <strong>{block.label}</strong>
                  <span>
                    {block.start}–{block.end} min
                  </span>
                </li>
              )
            })}
          </ol>
        ) : (
          <p>
            There’s no room for a full focus block. Add time or choose a shorter
            block.
          </p>
        )}
        {feedback && <p role="status">{feedback}</p>}
        {exportOpen && (
          <label className="tool-field">
            Schedule text
            <textarea
              className="fd-input"
              rows={6}
              readOnly
              value={scheduleText(plan)}
            />
          </label>
        )}
      </section>
    </section>
  )
}
