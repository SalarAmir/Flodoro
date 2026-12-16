# Account database schema

Migration `supabase/migrations/20261216010000_account_foundation.sql` defines the account tables. Each table uses its UUID primary key as an indexed foreign key to `auth.users.id`, with deletion cascading when a user is removed through an authorized administrative flow.

| Table | Columns and rules |
| --- | --- |
| `profiles` | `id`, optional trimmed display name of 1–60 characters, optional timezone label of 1–64 characters, creation and update timestamps. The timezone field is reserved for later use. |
| `user_preferences` | `user_id`, optional paired integer-minute bounds within 1–240, pause policy, optional preferred environment, server-owned revision and update time. Both bounds null represent the app default. Equal bounds are valid. |
| `entitlements` | `user_id`, plan `free` or `plus`, status `active`, `inactive`, `revoked`, or `canceled`, optional access expiration, and update timestamp. New accounts start on Free. Canceled access requires an expiry. |
| `progression` | Per-account revision, lifetime focus minutes and completed sessions, Rest Credit balance, retreat progress and tokens, and equipped keepsake. |
| `focus_sessions` | Per-account session ID and authoritative kind, duration, pause mode, mission, environment, state, deadline or paused duration, outcome, and internal receipt. An account can have only one current session. |
| `user_keepsakes` | Unique collectible unlocks per account. |
| `reward_transactions` | Session-linked reward or redemption ledger. A uniqueness constraint prevents duplicate reward rows on retry. |
| `guest_imports` | One imported browser baseline per account, with a unique import key. |

The Auth insert trigger initializes one row per table using the actual Auth ID. It ignores user metadata and handles rows idempotently. The migration fills missing rows for existing Auth users. The trigger runs in `flodoro_private` with an empty search path and fully qualified targets. The private schema and trigger functions are inaccessible to browser roles.

## Grants and row policies

| Role | Profiles | Preferences | Entitlements |
| --- | --- | --- | --- |
| `anon` | No privileges | No privileges | No privileges |
| `authenticated` | Own row read and display name/timezone update | Own row read. Changes through `cloud_session` | Own row read |
| `service_role` | Server maintenance | Server maintenance | Server maintenance |

RLS reads the authenticated subject using `auth.uid()` and checks the corresponding live Auth session and confirmed email. An update includes both row visibility and ownership checks. Preferences revision increments on the server. Membership writes use the private service-role writer. The client uses its own ID to narrow a profile save if the active account changes in another tab. Authorization comes from the JWT and the database policy.

The private `session_operations` table tracks accepted command IDs. Account deletion cascades through application rows and Auth sessions. The JSON export includes `format: "flodoro-account"`, `version: 1`, `exportedAt`, `profile`, `preferences`, `sessions`, `progression`, `keepsakes`, `rewardTransactions`, `guestImport` and `membership`. History records include timestamps, planned and elapsed durations, mission and outcome. Account export omits private command identifiers, credentials and browser-only fields.

SQL tests use two disposable Auth users and exercise anonymous access, own-row permissions, cross-user access, range constraints, server-owned revisions and entitlement writes. The TypeScript types reflect the migrated `public` schema. [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) · [User data](https://supabase.com/docs/guides/auth/managing-user-data)
