# Flodoro backend release report

The backend foundation adds optional verified accounts, cloud progression, a one-time guest import, revisioned cross-device focus sessions, earned rest, and reward ledgers. Phase 1.3 adds account export and deletion, session-aware access rules, keyset history, a server-controlled membership model, and a public privacy page. See [schema](DATABASE_SCHEMA.md), [security review](SECURITY_REVIEW.md), and [production setup](PRODUCTION_SETUP.md).

## Database and API verification

- Applied all three migrations to an isolated local stack. The existing local database remained intact. The production database and SMTP were outside the verified access for this release.
- The database suite covers owner isolation, token liveness, entitlement permissions, revision conflicts, exactly-once completion, keyset page boundaries, explicit deletion confirmation, active-session protection, and cascade behavior.
- Real loopback Auth and Mailpit verified signup, confirmation, session recovery, logout, revoked refresh, and password recovery. A separate authenticated API test verified owner-only export and history, concurrent idempotent deletion, and denial for the deleted user's previously issued token. Real deadline tests verified single completion credit and reward posting under concurrent requests.

## Performance and release gates

- Cloud journal starts with up to 50 entries and loads 20 per older-history request. The API caps each page at 50. Timeline, recent missions, and seven-day completed-work queries have supporting indexes.
- The timer runs locally between server transitions. Account clients coalesce in-flight requests and sync while visible at 12-second intervals with bounded retry backoff. Observed loopback JSON was 684 bytes for an empty account snapshot and 113 bytes for an unchanged revision before compression. Export intentionally includes full account history.
- Browser clients are gated by `VITE_FLODORO_ACCOUNTS_ENABLED`. The Netlify frontend can be released in guest mode while Supabase verification, hosted migrations, and external signup and recovery delivery remain pending.
- The extension handoff documents integration contracts and independent PKCE design work. Extension code, billing, OAuth, and website blocking are outside this release.

Deployment evidence belongs to the exact Git, GitHub Actions, and Netlify records for this release.
