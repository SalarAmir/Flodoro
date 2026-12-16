# Backend architecture

For the Phase 1.2 account timer, see [cloud sync](CLOUD_SYNC.md) and [the session contract](SESSION_CONTRACT.md). The sections below describe the Phase 1.1 account foundation and the guest storage model.

Phase 1.1 adds optional Supabase accounts to the static Vite application. The same browser can use the timer, earn rewards, and access public tools as a guest. Accounts manage identity, a display name, and a read-only membership.

| Layer | Responsibility |
| --- | --- |
| `src/lib/backend` | Allowlisted configuration, one lazy browser client, PKCE auth adapter, typed database operations and generated schema types |
| `src/hooks/use-auth.ts` | Subscribes React to a minimal identity snapshot derived from Supabase auth events |
| `src/components/auth` | Account navigation, email/password flows, callback and account settings |
| `supabase` | Local stack configuration, schema migration, email templates and PostgreSQL policy tests |
| Netlify and Vite | Static public HTML, private-flow documents excluded from the sitemap, and exact auth-route rewrites |

## What stays in the browser

The version 3 `flodoro:timer` snapshot stores timer settings, the revealed draft, active deadlines and paused time, task text for the current session, XP, cosmetic collection, Rest Credits, Special Rest, and recent history and missions. Existing browser locks coordinate writes, and completion awards use the session ID. Draft and active session recovery continue through the timer store. Onboarding has a separate browser flag and keeps individual answers in memory. [Local persistence](../PERSISTENCE.md)

The account SDK uses separate origin-scoped storage for its session and PKCE verifier. Login, signup, reset and sign-out leave the guest keys intact. Guest timer actions use browser storage. Signed-in sessions use the account store described in [Cloud sync](CLOUD_SYNC.md). Account identifiers, callback data, emails, and form values are excluded from analytics.

## Future sync boundary

`user_preferences` stores whole-minute duration bounds, pause policy and a preferred focus environment for signed-in accounts. Ambient audio, volume, notifications and operating-system permission, motion, appearance, analytics consent and onboarding answers remain device-specific. Account export and deletion are public-launch work for Phase 1.3.

See [database schema](DATABASE_SCHEMA.md), [authentication](AUTHENTICATION.md), and [setup](SUPABASE_SETUP.md).
