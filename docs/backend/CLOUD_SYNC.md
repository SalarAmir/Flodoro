# Cloud sync

Phase 1.2 keeps two workspaces. Guests use the versioned browser timer store. Signed-in users use the same screens and timer projection with a PostgreSQL-backed store. A guest run already in progress stays open through its result.

The account owns drafts, sessions, rewards, keepsakes and equipment, plus duration bounds, pause preference and preferred focus environment. Task text, appearance, audio, notifications, motion, analytics consent and questionnaire answers remain on the device.

The client reconciles when an account opens, a tab becomes visible, the network returns, and approximately every 12 seconds while visible. A cross-tab cache event also triggers reconciliation when its revision advances. Countdown ticks use a local estimate of the server clock. When the known revision is current, the server returns a small acknowledgement unless a deadline needs processing. Requests in flight are shared. Retry delay grows to at most 60 seconds.

The browser stores an operation UUID and expected revision before sending a write. The server distinguishes duplicates from stale changes. A timeout retains the operation for retry. Ordinary app commands have a 30-second validity window for first execution, so returning after an outage cannot start an old queued timer or spend credits. An already committed command can still be acknowledged after that window. When the application shell can load, the cache restores the active ID and countdown. A hard offline reload that cannot load the shell needs reconnection. At the deadline, rewards stay pending until confirmed. Starts, pauses, endings, and credit spending require a connection. Local guest play has its own balances and history.

Caches and retries are scoped to one account. The RPC derives ownership from the verified subject and checks the expected account. Switching accounts detaches the old store. Browser caches are convenience copies within the current browser profile.

The Progress screen shows a rolling seven days and calendar week beginning Monday in the browser's timezone. Signed-in aggregates come from dated sessions on the server. The first signed-in history load includes up to 50 entries. Load older sessions uses a timestamp and ID cursor with 20 entries per request. Guest aggregates use retained history. Imported lifetime totals are shown even when their individual sessions are no longer available.

## Local verification

The [cloud progression migration](../../supabase/migrations/20261216020000_cloud_progression.sql) was applied to the local Supabase stack and the TypeScript database types were regenerated. ESLint, TypeScript, 151 Vitest tests, 57 PostgreSQL assertions, the production build, and the SEO audit for all 14 canonical documents passed.

The authenticated integration test used separate clients and a real server deadline. It covered racing starts and controls, ordinary and Special Retreat redemptions, import retries, and one-time rewards. Playwright recovered a live session in a second browser context and another tab, retried a lost Start response with the same operation ID, and recovered pending rewards after an offline deadline. A same-browser account switch showed only the new account's history. The browser checks covered 1440, 390 and 320 px in Chromium.

Accounts are built for local verification in this phase. Hosted rollout requires the Phase 1.1 email delivery and Phase 1.3 account-management release gates.

See [session contract](SESSION_CONTRACT.md), [reward integrity](REWARD_INTEGRITY.md), and [guest migration](GUEST_MIGRATION.md).
