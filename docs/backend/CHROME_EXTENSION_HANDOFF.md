# Chrome extension handoff

## Identity and authentication

The shared account identifier is the verified Supabase Auth subject. A future Manifest V3 extension should use its own approved sign-in callback and independent PKCE session. Evaluate Chrome's identity flow, fixed extension ID, exact redirect registration, and provider compatibility as a focused next stage. Keep tokens out of page URLs, ordinary web storage shared with the site, content scripts, and external messages. Limit extension token access to the trusted background context and document logout and account switching before implementation.

## Timer and operation contract

Reuse shared integer-minute duration, deadline, and pause rules from the web app. Authenticated clients obtain the authoritative draft via `cloud_session`. A draft contains a session ID, selected duration, pause mode, mission and scene. Start references that draft and its revision. Active countdowns derive from a deadline calibrated with server time. Paused sessions retain remaining milliseconds. The server owns completion, receipt amounts, and break redemption. See [session states and payloads](SESSION_CONTRACT.md).

Send a unique operation UUID with each mutation and retain it across uncertain retries. Outdated revisions return the current snapshot with `stale_revision`. Prompt users to review the resulting state before attempting another action. Respect `operation_expired`, `invalid_transition`, `insufficient_balance`, `not_elapsed`, and `42501` for a missing or invalid account session. Reconnect with a bounded sync request using a known revision. Avoid retrying every countdown second. Show pending rewards offline until the server confirms the outcome.

## Rewards and entitlements

The same completion transaction writes the session and XP, Rest Credits, Special Rest, keepsakes, and reward ledger. Break redemptions share the timer write. Clients must not change balances directly. Use the common capability identifiers in `src/lib/backend/entitlements.ts` and enforce any future premium behavior on the server. Local guest imports are unverified and confer no premium access. A future website-unlocking credit system has no contract in this stage.

Account-scoped storage must be cleared on account switching or deletion while preserving any separate guest data. Keep analytics opt-in independent of account state. The extension, permissions, blocking, and website integration belong to a separate implementation phase.
