import { useRef } from "react"
import { AlertDialog } from "@base-ui/react/alert-dialog"
import { Ticket, Trees } from "lucide-react"
import * as m from "motion/react-m"

import { SPECIAL_REST, type RestAward, type RestBalance } from "@/lib/rest"
import { Action, Meter, timing } from "./primitives"

export function RestProgress({
  balance,
  award,
  onRedeem,
  animated = false,
}: {
  balance: RestBalance
  award?: RestAward
  onRedeem?: () => void
  animated?: boolean
}) {
  const cancel = useRef<HTMLButtonElement>(null)
  const unlocked = award?.tokens ?? 0
  const threshold = SPECIAL_REST.pointsPerToken
  const milestone = animated && unlocked > 0 ? award : undefined

  return (
    <section className="rest-progress" aria-label="Special Rest Progress">
      <div className="rest-progress-main">
        <div className="rest-progress-header">
          <strong>Special Rest Progress</strong>
          <span>
            {balance.points} / {threshold}
          </span>
        </div>
        <div className="rest-progress-meter" data-milestone={!!milestone}>
          <Meter
            label="Points toward Special Rest"
            value={balance.points}
            max={threshold}
            from={unlocked ? undefined : award?.before}
            reduceMotion={!animated || !!milestone}
          />
          {milestone && (
            <m.span
              className="meter-fill"
              aria-hidden="true"
              initial={{ scaleX: milestone.before / threshold }}
              animate={{
                scaleX: [
                  milestone.before / threshold,
                  1,
                  balance.points / threshold,
                ],
              }}
              transition={{
                duration: 0.72,
                times: [0, 0.65, 1],
                ease: "easeOut",
              }}
            />
          )}
        </div>
        {award ? (
          <p>+{award.earned} Special Rest Progress from this session</p>
        ) : (
          <p>Earn a token every {SPECIAL_REST.pointsPerToken} points.</p>
        )}
        {!!unlocked && (
          <p className="rest-unlock" role="status">
            <m.span
              aria-hidden="true"
              initial={animated ? { scale: 0.7, rotate: -15 } : false}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ duration: animated ? timing.reward : 0 }}
            >
              <Ticket />
            </m.span>
            {unlocked === 1
              ? "Special Rest token earned"
              : `${unlocked} Special Rest tokens earned`}
          </p>
        )}
      </div>
      <div className="rest-progress-actions">
        <span>
          <Ticket aria-hidden="true" /> {balance.tokens}{" "}
          {balance.tokens === 1 ? "token" : "tokens"} saved
        </span>
        {!!balance.tokens && onRedeem && (
          <AlertDialog.Root>
            <AlertDialog.Trigger render={<Action />}>
              <Trees aria-hidden="true" /> Visit Rest Retreat
            </AlertDialog.Trigger>
            <AlertDialog.Portal>
              <AlertDialog.Backdrop className="fd-scrim" />
              <AlertDialog.Popup
                className="fd-dialog fd-alert"
                initialFocus={cancel}
              >
                <AlertDialog.Title>
                  Visit the Lakeside Retreat?
                </AlertDialog.Title>
                <AlertDialog.Description>
                  Use one Special Rest token for a {SPECIAL_REST.minutes}-minute
                  retreat. You can pause or leave whenever you like.
                </AlertDialog.Description>
                <div className="dialog-actions">
                  <AlertDialog.Close ref={cancel} render={<Action />}>
                    Save for later
                  </AlertDialog.Close>
                  <AlertDialog.Close
                    onClick={onRedeem}
                    render={<Action primary />}
                  >
                    Start Rest Retreat
                  </AlertDialog.Close>
                </div>
              </AlertDialog.Popup>
            </AlertDialog.Portal>
          </AlertDialog.Root>
        )}
      </div>
    </section>
  )
}
