# Supabase setup

Phase 1.1 runs locally and is awaiting a separate public release. The v3 CLI configuration is in `supabase/config.jsonc`. Use Node 24, Docker, and Supabase CLI 3.6.0.

## Local development

```sh
npm ci
npx --yes supabase@3.6.0 start -x studio,postgres-meta,edge-runtime,storage-api,realtime,imgproxy,logflare,vector,supavisor
npx --yes supabase@3.6.0 status
```

In `.env.local`, set `VITE_SUPABASE_URL=http://127.0.0.1:54321` and copy only the **Publishable** key from local status into `VITE_SUPABASE_PUBLISHABLE_KEY`. Start Vite and open `http://127.0.0.1:5173/app`. Leave both variables empty to verify guest mode. Mailpit captures local confirmations and password resets at `http://127.0.0.1:54324`. The app and email link must use the same host and port. The local allowlist contains `127.0.0.1` and `localhost` on Vite ports 5173 and 4173, with the exact `/auth/callback` path.

```sh
npx --yes supabase@3.6.0 migration up --local
npx --yes supabase@3.6.0 gen types typescript --local --schema public > src/lib/backend/database.types.ts
npx --yes supabase@3.6.0 test db
npm run test:auth:local
npm run lint
npm run typecheck
npm test
npm run build
```

Use UTF-8 output for regeneration on Windows. The Auth integration test sends mail only to the loopback Mailpit stack and uses a unique disposable user each run. Run the existing SEO audit against the built site on local preview. The audit checks HTTP 404 responses and that all six account routes remain outside the sitemap.

## Phase 1.1 verification

- Node 24 lockfile install, lint, type checking, production build and all 146 Vitest tests passed.
- All 21 pgTAP assertions passed against the Supabase CLI PostgreSQL stack. The tests covered anonymous access, two-user isolation, validation, revision ownership and membership write protection.
- The real local Auth test passed signup, blocked unverified login, confirmation, login, session restoration, logout, revoked refresh, and password reset. Confirmation and recovery emails arrived in Mailpit.
- Playwright verified the built account flow at 1440, 390 and 320 px, including display-name persistence and recovery. An unconfigured build supported a guest focus session and recovered it after account-page navigation without contacting Supabase.
- The final local SEO audit verified 14 canonical documents, 30 internal link targets and six images. The account documents were `noindex` and excluded from the sitemap.

## Hosted setup and release gates

1. Inspect the intended project and schema before applying the migration. Keep staging separate from production. Apply forward migrations through the reviewed deployment process. A hosted database must never be reset.
2. Set the Auth Site URL to `https://flodoro.app` and allow `https://flodoro.app/auth/callback` exactly. Add isolated, explicitly approved origins only after equivalent application allowlist changes. Keep email confirmation, refresh token rotation and a password minimum of at least 12 enabled. Keep provider signup closed until launch readiness.
3. Configure an SMTP provider in the Supabase Auth dashboard. Store its host, port, account and password in the provider settings. Verify the sender domain and its DNS setup with the mail provider. Use the versioned templates in `supabase/templates` as a starting point, retaining the provider confirmation URL. Disable tracking or link rewriting on authentication emails. Verify externally delivered signup and reset links, expiry, retry and delivery before public use. [Supabase custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) · [Email templates](https://supabase.com/docs/guides/auth/auth-email-templates) · [Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
4. Follow [production setup](PRODUCTION_SETUP.md) to verify hosted account access, then configure the public project values and `VITE_FLODORO_ACCOUNTS_ENABLED`. Coordinate the separate hosted signup gate with provider signup controls after external email delivery is verified.

Keep all service-role and secret keys, management tokens, database passwords and SMTP credentials out of Vite variables, commits and browser bundles. The existing network policy already supports the configured HTTPS endpoint. Auth callback routes additionally suppress outgoing referrers. The application has no deployed account environment in this phase.

## Cloud sync integration test

Phase 1.2 adds `npm run test:cloud:local`. Provide the local stack's secret API key through the shell variable `FLODORO_LOCAL_TEST_SECRET_KEY` for that command only. The test contacts `127.0.0.1:54321`, creates disposable confirmed accounts, races requests from separate authenticated clients, waits for a one-minute server deadline and removes the test accounts. The regular browser build continues to use only the publishable key. [Cloud sync verification](CLOUD_SYNC.md#local-verification)
