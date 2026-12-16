# Session contract

The authenticated `cloud_session` RPC accepts the expected account, action, operation UUID, expected account revision, action payload, and display timezone. For writes, use the revision from the current snapshot and retain the operation UUID through retries. The response includes the server time, account revision, current session, progression, history, and any domain rejection.

| State | Accepted actions |
| --- | --- |
| Idle | Prepare a work draft, change preferences, equip a keepsake, or redeem an eligible break |
| Ready | Reveal the server-selected length, reroll, choose a compatible mission, change preferences, start the shown draft, or redeem rest |
| Running | Reconcile elapsed time, end early, or pause if the locked policy allows it. Pausable work may reset to a full paused countdown. |
| Paused | Resume, end early, or reset pausable work |
| Completed | Acknowledge, prepare another work draft, or redeem eligible rest from a completed work result |

Preparing or rerolling draws uniformly across the inclusive whole-minute bounds, defaulting to 25–55. New account bounds are 1–240 minutes. Start validates the shown duration, mission, environment, and current pause preference. Session metadata is locked from that point. The database enforces a single current row per account.

Deadlines, paused remainder, and active-segment time are independent of frontend clocks. A reset discards countdown progress while preserving actual active time already observed by the server. Rewards and lifetime focus use the completed planned duration. Terminal results distinguish elapsed time from early ending. Imported sessions retain the timing metadata that is available.

The source input supports `web` and `chrome`. An eventual extension can use the same authenticated RPC, revision checks, and retry IDs. The server validates allowed transitions independently of the caller.
