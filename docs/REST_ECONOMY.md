# Earned timed rest

Flodoro awards one Rest Credit (RC) per completed focus minute. Credits can be saved indefinitely. The app never starts a break automatically, and users can stop or step away whenever they need to.

## Credit rules

The [economy configuration](../src/lib/rest-credits.ts) defines the earning rate, the cost per rest minute, the redemption bounds, and the economy schema version. One minute of ordinary timed rest costs 3 RC. A balance of 15 RC unlocks a 5-minute timed break. The maximum is the lesser of 15 minutes or the balance divided by 3 and rounded down. Every whole minute from 5 through that maximum is selectable. The picker shows the exact cost and resulting balance before confirmation.

| Completed focus | Credits earned | Longest available break with that balance | Credits left after taking it |
| --- | ---: | ---: | ---: |
| 20 minutes | 20 | 6 minutes | 2 |
| 25 minutes | 25 | 8 minutes | 1 |
| 30 minutes | 30 | 10 minutes | 0 |
| 37 minutes | 37 | 12 minutes | 1 |
| 55 minutes | 55 | 15 minutes | 10 |

Elapsed focus awards XP, RC, and Special Rest Progress through the same completion transition. Early exits and all breaks earn zero in each system. Spending RC leaves lifetime XP, levels, cosmetics, and Special Rest untouched. The separate [Special Rest token](EXPERIENCE_ENHANCEMENTS.md) still takes 100 progress points and opens the 20-minute Lakeside Retreat for one token.

## Redemption and recovery

- The lobby and a completed focus result can open the break picker. Opening or dismissing it costs nothing. Confirming starts one pausable break. The same timer prevents simultaneous work and breaks.
- The timer store reads the latest snapshot under a same-origin Web Lock, verifies the request's redemption counter, balance, and current session, then saves the debit and running timer in one write. A stale confirmation or failed write consumes no credits. The current count and up to 100 issued break IDs track confirmed purchases. There is no reset of a paid countdown or refund for an early exit.
- On refresh, the original session ID, redeemed duration, credit cost, and deadline or paused remainder are restored. An expired break is reconciled as completed with zero awards. Two tabs see the same saved result and credit balance. The Web Lock coordinates participating tabs on this browser and origin. It cannot provide cross-device guarantees.
- Browsers that block storage or Web Locks can still run the focus timer. Credit and token redemptions require durable local storage and coordination. See [local persistence](PERSISTENCE.md).

## Migration and balancing

Version 3 snapshots add a version 1 credit ledger. Version 1 or 2 snapshots receive a one-time grant for deduplicated elapsed focus entries in the most recent 50 stored history rows that match an awarded-session ID. Where those records are absent the balance starts at zero. Lifetime XP totals are never converted. A legacy break already in progress, including a 25-minute break, keeps its original duration and incurs no charge. The legacy 25-minute picker preference is shown as 15 for new redemptions. Existing XP, keepsakes, preferences, work sessions, and Special Rest tokens carry forward.

Future changes to earning rate, cost, or limits can be made in the economy configuration. Decide how changes affect legacy saved durations, prices, and prior balances before shipping. Save the confirmed charge on every active paid session so later balancing cannot reprice it.

## Verification

- Vitest passed 120 tests in nine files. Rest regressions cover earning and carryover, validation, competing redemptions, failed writes, refresh, independent Special Rest, and migration. TypeScript, ESLint, and the production build passed.
- Playwright Chromium exercised the lobby, completion, and break picker at 1440, 1024, 768, 390, and 320 CSS px. One 37-minute focus awarded 37 RC and a 12-minute break cost 36 RC. Refresh and a second tab kept the active break and the 1 RC balance. A separate 20-minute Lakeside Retreat used its token and left the credit balance intact.
- The production preview verified that an unpausable session kept its Moonlit Observatory environment while the preferred environment changed to Cloud Workshop, recovered unchanged after reload, and added zero RC on early exit. Desktop and mobile screenshots were captured in Chromium. Physical devices and other browser engines were outside this pass.
- Two browser tabs confirmed a 5-minute break at the same time against a 26 RC balance. Both showed the same break ID, one redemption, and 11 RC remaining.

## Files changed

| Area | Files |
| --- | --- |
| App layout and controls | `src/App.tsx`, `src/flodoro.css`, `src/components/theme-provider.tsx`, and `src/components/flodoro/{lobby,break-choices,session,rest-progress,preferences}.tsx` |
| Break descriptions | `src/components/flodoro/{landing-details,public-landing}.tsx` |
| Timer, economy, and environment | `src/lib/{timer,timer-store,rest-credits,rewards,settings,novelty,environments}.ts` |
| Regression tests | `src/lib/{timer,timer-store,rest-credits,environments}.test.ts` |
| Documentation | `AGENTS.md`, `README.md`, and `docs/{ANALYTICS,DESIGN_SYSTEM,EXPERIENCE_ENHANCEMENTS,MVP_SCOPE,PERSISTENCE,PRODUCT_BRIEF,REST_ECONOMY,USER_FLOWS}.md` |
