import { Coffee } from "lucide-react"
import { BREAK_MINUTES, type BreakMinutes } from "@/lib/timer"
import { Action } from "./primitives"

export function BreakChoices({
  onChoose,
  preferred,
}: {
  onChoose: (minutes: BreakMinutes) => void
  preferred: BreakMinutes
}) {
  return (
    <div className="break-choices" role="group" aria-label="Optional breaks">
      <span>
        <Coffee aria-hidden="true" /> Take a break
      </span>
      {[
        preferred,
        ...BREAK_MINUTES.filter((minutes) => minutes !== preferred),
      ].map((minutes) => (
        <Action
          className="inline-action"
          data-preferred={preferred === minutes}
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
