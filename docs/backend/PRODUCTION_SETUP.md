# Production account setup

The existing Git-backed Netlify site serves `https://flodoro.app` from `SalarAmir/Flodoro` on `main`. Public guest mode remains available throughout account rollout. The Supabase project, credentials, backups and SMTP must be confirmed by the owner.

## Verify the hosted project

1. Provide the project reference from the Flodoro Supabase dashboard and grant approved project access or run `supabase login` in your own terminal. Compare project organization, name, reference, and API origin before linking. Recoverable database backups or a private export should be verified before applying migrations.
2. Test the three tracked migrations against a fresh local project. On the confirmed hosted project, inspect `supabase migration list`, review the pending SQL with `supabase db push --dry-run`, and apply only the reviewed migrations with `supabase db push`. Never reset a hosted environment. No Edge Functions or production seed data are required for this stage.
3. Keep the Data API exposed schema to `public` with restricted grants. Verify Auth session liveness, authenticated grants, owner read isolation, unique reward constraints, and deletion on designated test accounts.

## Configure Auth and delivery

1. Set Site URL to `https://flodoro.app`. Allow `https://flodoro.app/auth/callback` exactly. Leave wildcard redirects out of production. Configure email confirmation, refresh-token rotation, a 12-character minimum password, and session expiry policies. Keep third-party OAuth disabled for this release.
2. Configure a verified sender and an approved SMTP provider in Supabase Auth. Store SMTP credentials there. Use the confirmation and recovery templates in `supabase/templates` and disable link rewriting. Review SMTP delivery limits and Supabase Auth signup, recovery, password and token rate limits. Add appropriate provider-side abuse protection before opening public signup.
3. Verify external inbox delivery and link completion for both email verification and password recovery. Use the same browser and origin that initiated the request. Exercise expiry, resend behavior, and session restoration. Confirm cross-browser sync, import, signed-in privacy controls, and account deletion with designated fixtures.

## Enable the frontend

Set these Netlify production build variables only after verification.

| Variable | Value |
|---|---|
| `VITE_SUPABASE_URL` | HTTPS API origin of the confirmed Flodoro project |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | That project's browser-safe `sb_publishable_` key |
| `VITE_FLODORO_ACCOUNTS_ENABLED` | `true` after hosted validation |
| `VITE_SUPABASE_SIGNUP_ENABLED` | `true` after production email delivery and abuse controls are verified |

Keep Supabase provider signup closed while testing existing accounts. The build variable controls the UI. The provider controls whether its API accepts new accounts. For a frontend rollback, disable the build gate and redeploy or restore the prior ready Netlify deploy. For a signup incident, close provider signup as well. Pause cloud writes before starting any database restore and confirm the restore point with the owner. Confirm the published privacy contact, backup retention, log retention, and provider disclosures before enabling accounts.

Official references [migrations](https://supabase.com/docs/guides/deployment/database-migrations), [Auth redirects](https://supabase.com/docs/guides/auth/redirect-urls), [SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [rate limits](https://supabase.com/docs/guides/auth/rate-limits).
