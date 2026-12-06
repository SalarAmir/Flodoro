# Flodoro local persistence

Flodoro stores its state under `flodoro:timer` in localStorage for the current origin and browser profile. Accounts and cross-device sync are outside this model. The React UI reads and updates the same store.

## Version 2 snapshot

| Field | Stored data |
| --- | --- |
| `version`, `generation`, `visited` | Schema version, reset marker, and first-visit marker. |
| `preferences` | `mode` is pausable or unpausable. `customRange: null` selects the default 25–55 minutes. `{min,max}` selects inclusive whole-minute bounds from 1 through 240, including equal bounds. Older range preferences above the cap fall back to the default. |
| `settings` | Light, dark, or system appearance, preferred environment, quiet mode, motion override, reveal and direct-choice settings, preferred 5-, 10-, 15-, or 25-minute break, completion sound and notification choices, and optional analytics choice. `ambient` stores enabled, muted, volume, and a theme/silence/track selection. Analytics grants remain scoped to the public destination and disclosure revision. |
| `timer` | Idle, revealed draft, running, paused, or an unacknowledged result. A draft stores the rolled duration and mission/scene IDs. A started session carries its unique ID, original duration and pause policy, mission/scene, optional task and equipped cosmetic, and start time on new sessions. Running state carries a deadline and the remainder as of Start or Resume. Paused state stores the exact remainder. Results record elapsed or ended and a terminal timestamp. |
| `progression`, `receipt` | Lifetime completed focus count and minutes, which derive XP and level, unlocked and equipped cosmetics, and up to 100 recent awarded session IDs. The current completed work result may carry its XP, keepsake, and Rest Progress award receipt. |
| `rest` | Carried Rest Progress points, available token count, and the number of confirmed redemptions. Older snapshots start at zero. The active or unacknowledged retreat is a break with `variant: "retreat"`. |
| `history`, `recentMissions` | The most recent 50 completed or early-ended focus sessions and 5 recently started mission/scene pairs. History stores the scheduled minutes, outcome, IDs, and finish time. Task text stays out of history. Breaks stay out of focus history and progression. |

Version 1 timer snapshots still load. Migration brings over the former theme, reduced-motion, and discovery keys, preserves lifetime totals before trimming the old award ledger, and retains pending results and active timers. Legacy sessions may have no original start time, and historical ledger IDs cannot reconstruct details. Migration writes on visit or the next accepted change. Invalid fields use defaults or fall back to a safe idle timer. Unreadable JSON and unsupported versions remain intact until a confirmed reset.

## Recovery and coordination

Optional onboarding uses a separate versioned `flodoro:onboarding` key with a completion or skip marker. Individual answers and the profile exist in memory only. Clearing local data also removes the marker. [Onboarding](ONBOARDING.md)

- A running timer reconstructs its remainder from its absolute deadline. Paused time does not count. Reloading preserves the revealed draft or the started session's ID, mission, duration, and locked pause policy. Previously saved sessions, history, and XP above the new range cap remain readable.
- A completion transition commits the terminal result, history, XP, and receipt together. Early exits record an outcome and leave awards intact. Reopening a completed result shows its saved receipt. An expired running timer may be reconciled at return, even if no tab was open at its deadline.
- Rest Progress uses the same award ID ledger as XP. Redemption requires a current redemption count and a successful durable commit of the token balance and new break. A failed write preserves the saved token. Apps without coordinated local writes can still run ordinary breaks.
- A same-origin Web Lock serializes this app’s read, validate, and write sequence. Storage events, page show, visibility, and focus refresh other views. Only the active-to-terminal transition can award a result, including after the oldest recent award IDs have aged out. This is cooperative browser coordination around one storage key, with browser storage durability limits.
- If the browser blocks storage or Web Locks, Flodoro remains usable in memory. Newly started in-memory sessions earn temporary progress. A shared active session cannot add XP without a durable completion write. On a failed write, returning with storage available can reconcile the last saved timer.
- **Clear local data** requires confirmation. It replaces the snapshot with defaults and a new reset marker under the same lock, removes the legacy keys when available, and invalidates stale actions from tabs still showing the old marker. If persistence is unavailable, the reset applies in the current tab and previously saved data may return.
- Analytics is disabled when persistence cannot coordinate consent and transitions. Clearing local data resets the saved choice. Analytics IDs live only in memory. [Analytics consent and data](ANALYTICS.md#consent-and-data)

## Alerts and limitations

Sound and notifications are off initially. Browser notifications require permission and support for page notifications. Sound may require a user gesture after a reload. Quiet mode suppresses alerts. Delivery depends on an executing page, browser permissions, and operating-system settings. Browser notification permission is controlled by the browser and survives an in-app data reset.

Device clock changes can affect deadlines. Browser data clearing, private browsing, device changes, or storage eviction can affect what is available on return.
