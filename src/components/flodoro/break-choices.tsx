import { Coffee } from "lucide-react"
import { BREAK_MINUTES, type BreakMinutes } from "@/lib/timer"
import { Action } from "./primitives"

export function BreakChoices({
  onChoose,
}: {
  onChoose: (minutes: BreakMinutes) => void
}) {
  return (
    <div className="break-choices" role="group" aria-label="Optional breaks">
      <span>
        <Coffee aria-hidden="true" /> Take a break
      </span>
      {BREAK_MINUTES.map((minutes) => (
        <Action
          className="inline-action"
          key={minutes}
          aria-label={"Take a " + minutes + "-minute break"}
          onClick={() => onChoose(minutes)}
        >
          {minutes} min
        </Action>
      ))}
    </div>
  )
}
