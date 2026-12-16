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

## Build and browser verification

| Check | Result |
|---|---|
| Node 24 and clean `npm ci` | Passed in a temporary install directory |
| ESLint and TypeScript | Passed |
| Vitest | 152 passed in 18 files |
| PostgreSQL | 81 passed in 3 files on the final fresh stack |
| Production build | Passed in a clean source copy and GitHub Actions |
| npm audit | Zero reported advisories |
| Live SEO audit | 14 canonical documents, 31 internal link targets, 6 images, and expected 404 responses |

Playwright Chromium verified fresh guest entry, skipping onboarding, a default whole-minute duration, a one-minute custom focus completion, local rewards, free tools, and privacy in the production build. It also checked the published account gate and security headers. Local account runs covered verification, password reset, account switching, export, keyboard dialog cancellation, deletion blocked during focus, confirmed deletion and scoped cache cleanup. Two independent browser contexts verified import, restored progress, active-session recovery, lost-response retry with the same operation ID, offline countdown, and a single history entry and reward after completion. Guest and account-management layouts were exercised at 1440, 1024, 768, 390 and 320 px with reduced motion. Browser coverage was Chromium.

### Production Lighthouse

One Lighthouse 12.8.2 mobile lab run per route. Scores are out of 100.

| Page | Performance | Accessibility | Best practices | SEO | LCP | TBT | CLS |
|---|---:|---:|---:|---:|---:|---:|---:|
| `/` | 64 | 100 | 93 | 100 | 2.6 s | 2,150 ms | 0 |
| `/random-pomodoro-timer` | 73 | 100 | 93 | 100 | 2.5 s | 950 ms | 0 |
| `/app` | 84 | 100 | 93 | 69 | 2.5 s | 350 ms | 0 |

The app is intentionally noindex. The known Netlify badge CSP warning remained. Homepage main-thread blocking was high in this sample. These lab runs provide no field INP data. The shared entry script was about 95 kB gzip and the account SDK chunk was about 58 kB gzip. Public pages made no Supabase requests during browser verification.

## Production status

| Item | Status |
|---|---|
| Git application release | [`168dcf2d008ed3b07d7e0d1044c7b2f39a5a8717`](https://github.com/SalarAmir/Flodoro/commit/168dcf2d008ed3b07d7e0d1044c7b2f39a5a8717) pushed to `main` |
| GitHub Actions | [Verify Flodoro run 49886060877](https://github.com/SalarAmir/Flodoro/actions/runs/49886060877) succeeded |
| Netlify | [Deploy `6b22e7cdb7dc883fa90ed9d1`](https://app.netlify.com/projects/flodoro/deploys/6b22e7cdb7dc883fa90ed9d1) ready in production for the exact application commit |
| Guest app and SEO | Verified live on [flodoro.app](https://flodoro.app) |
| Hosted Supabase and SMTP | Pending. No confirmed hosted project or CLI authorization was available. Hosted migrations and external confirmation and recovery delivery remain unverified. |
| Public accounts | Closed. Enable after completing [production setup](PRODUCTION_SETUP.md). |

The guest release is live. Keep hosted accounts closed pending project confirmation, hosted migration checks, verified email delivery, abuse controls, and a live designated-account smoke test.
