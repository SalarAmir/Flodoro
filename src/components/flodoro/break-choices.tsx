import { useState } from "react"
import { Coffee, Sparkles } from "lucide-react"
import * as m from "motion/react-m"

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import type { CompletionReward } from "@/lib/rewards"
import {
  availableBreakMinutes,
  EARNED_BREAK_MINUTES,
  REST_CREDITS,
  REST_CREDIT_THRESHOLD,
  restCreditCost,
  type RestCredits,
} from "@/lib/rest-credits"
import { Action, Meter } from "./primitives"

export function BreakChoices({
  credits,
  preferred,
  onChoose,
  award,
  animated = false,
  primary = false,
}: {
  credits: RestCredits
  preferred: number
  onChoose?: (minutes: number, redemptions: number) => void
  award?: CompletionReward["credits"]
  animated?: boolean
  primary?: boolean
}) {
  const maximum = availableBreakMinutes(credits.balance)
  const eligible = maximum >= REST_CREDITS.minBreakMinutes
  const [selection, setSelection] = useState({
    minutes: preferred,
    redemptions: credits.redemptions,
  })
  const minutes = Math.max(
    REST_CREDITS.minBreakMinutes,
    Math.min(maximum, selection.minutes)
  )
  const cost = restCreditCost(minutes)
  const stale = selection.redemptions !== credits.redemptions

  return (
    <section
      className="earned-rest"
      data-featured={primary}
      aria-label="Earned timed rest"
    >
      <div className="earned-rest-heading">
        <h2>
          <Coffee aria-hidden="true" /> Earned timed rest
        </h2>
        <strong className="earned-rest-balance">
          {credits.balance.toLocaleString()} RC
        </strong>
      </div>
      {award && (
        <p className="earned-rest-award">
          +{award.earned.toLocaleString()} Rest Credits from this session
        </p>
      )}
      {award?.unlocked && (
        <m.p
          className="earned-rest-unlocked"
          role="status"
          initial={animated ? { opacity: 0.6, y: 4 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: animated ? 0.42 : 0 }}
        >
          <Sparkles aria-hidden="true" /> Timed break unlocked
        </m.p>
      )}
      {!eligible ? (
        <>
          <strong>Your rest is growing.</strong>
          <Meter
            label="Credits toward a timed break"
            value={credits.balance}
            max={REST_CREDIT_THRESHOLD}
            from={award ? credits.balance - award.earned : undefined}
            reduceMotion={!animated}
          />
          <p>
            Timed breaks unlock at {REST_CREDIT_THRESHOLD} RC. You can step away
            and rest anytime.
          </p>
        </>
      ) : (
        <>
          <p>
            You can start a timed break of up to{" "}
            <strong>{maximum} minutes</strong> or save your credits for later.
          </p>
          {onChoose ? (
            <Dialog
              onOpenChange={(open) => {
                if (open)
                  setSelection({
                    minutes: preferred,
                    redemptions: credits.redemptions,
                  })
              }}
            >
              <DialogTrigger
                render={
                  <Action
                    primary={primary}
                    className={primary ? "w-full" : undefined}
                  />
                }
              >
                {primary ? "Claim your earned break" : "Choose a timed break"}
              </DialogTrigger>
              <DialogContent className="fd-dialog">
                <DialogHeader>
                  <DialogTitle>Choose your timed break</DialogTitle>
                  <DialogDescription>
                    You have {credits.balance.toLocaleString()} Rest Credits and
                    can choose up to {maximum} minutes.
                  </DialogDescription>
                </DialogHeader>
                <div className="preference-stack">
                  <label className="earned-rest-field">
                    Break duration
                    <select
                      value={minutes}
                      onChange={(event) => {
                        setSelection({
                          ...selection,
                          minutes: Number(event.target.value),
                        })
                      }}
                      aria-describedby="earned-break-quote"
                    >
                      {EARNED_BREAK_MINUTES.filter(
                        (value) => value <= maximum
                      ).map((value) => (
                        <option key={value} value={value}>
                          {value} minutes
                        </option>
                      ))}
                    </select>
                  </label>
                  <p id="earned-break-quote" role="status">
                    {stale
                      ? "Your credit balance changed. Close and reopen this picker to confirm a new break."
                      : `${cost} RC to start · ${(credits.balance - cost).toLocaleString()} RC remaining`}
                  </p>
                  <p>
                    You can end the break early. Credits spent on the timer stay
                    spent.
                  </p>
                </div>
                <div className="dialog-actions">
                  <DialogClose render={<Action />}>Save for later</DialogClose>
                  <DialogClose
                    render={<Action primary disabled={stale} />}
                    onClick={() => {
                      if (!stale) onChoose(minutes, selection.redemptions)
                    }}
                  >
                    Start timed break
                  </DialogClose>
                </div>
              </DialogContent>
            </Dialog>
          ) : (
            <p>
              A timed break needs browser storage so your credit balance can be
              saved.
            </p>
          )}
        </>
      )}
    </section>
  )
}
