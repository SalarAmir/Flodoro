# Account database schema

Migration `supabase/migrations/20261216010000_account_foundation.sql` defines the account tables. Each table uses its UUID primary key as an indexed foreign key to `auth.users.id`, with deletion cascading when a user is removed through an authorized administrative flow.

| Table | Columns and rules |
| --- | --- |
| `profiles` | `id`, optional trimmed display name of 1–60 characters, optional timezone label of 1–64 characters, creation and update timestamps. The timezone field is reserved for later use. |
| `user_preferences` | `user_id`, optional paired integer-minute bounds within 1–240, pause policy, optional preferred environment, server-owned revision and update time. Both bounds null represent the app default. Equal bounds are valid. |
| `entitlements` | `user_id`, plan `free` or `plus`, status `active` or `inactive`, optional Plus expiration, update timestamp. New rows start on Free and Active. |

The Auth insert trigger initializes one row per table using the actual Auth ID. It ignores user metadata and handles rows idempotently. The migration fills missing rows for existing Auth users. The trigger runs in `flodoro_private` with an empty search path and fully qualified targets. The private schema and trigger functions are inaccessible to browser roles.

## Grants and row policies

| Role | Profiles | Preferences | Entitlements |
| --- | --- | --- | --- |
| `anon` | No privileges | No privileges | No privileges |
| `authenticated` | Own row read and display name/timezone update | Own row read and permitted settings update | Own row read |
| `service_role` | Server maintenance | Server maintenance | Server maintenance |

RLS reads the authenticated subject using `auth.uid()`. Browser grants exclude row creation, deletion, ownership and timestamp writes. An update includes both a row-visibility and an ownership check. Preferences revision increments on the server. No browser role can write membership fields. The client uses its own ID only to narrow a profile save if the active account changes in another tab. Authorization comes from the JWT and the database policy.

SQL tests use two disposable Auth users and exercise anonymous access, own-row permissions, cross-user access, range constraints, server-owned revisions and entitlement writes. The TypeScript types reflect the migrated `public` schema. [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) · [User data](https://supabase.com/docs/guides/auth/managing-user-data)
