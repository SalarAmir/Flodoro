# Flodoro backend security review

## Trust boundaries

- Guest mode uses browser storage and starts without an Auth or Data API request. Account creation is independent of analytics consent.
- Supabase Auth handles email verification, password recovery, token expiry, and refresh rotation. The browser uses PKCE with exact callbacks and removes callback parameters before rendering. The client recognizes verified email sessions. The database also checks for a verified email and a live, unexpired Auth session on protected reads and RPCs.
- The browser accepts only a publishable key. Keep service-role credentials, database connection strings, Auth signing keys, and SMTP credentials out of build variables and client logs. Local verification uses only disposable loopback test accounts.
- Public tables use RLS. Authenticated users can read their own rows and edit permitted profile fields. Timer preferences, sessions, rewards, imports, and entitlements change through reviewed database code. The private schema stays outside the Data API. Public privileged functions have fixed search paths, schema-qualified references, explicit grants, and verified ownership checks.
- State transitions run under a per-account progression lock. Revisions detect stale writes, operation IDs support retries, and ledger uniqueness and session outcome protect completion and spending. Legacy guest import is a one-time self-reported starting balance. Treat imported totals as unverified. They must never establish paid access or unlock a future off-site entitlement.

## Account data

- JSON export version 1 includes the user's profile, cloud preferences, history, progression, keepsakes, reward transactions, import summary, and membership. It excludes Auth credentials, JWTs, private operation IDs, and task text. Export includes full eligible history. App journal reads are bounded separately.
- Deletion takes explicit confirmation and a verified password-authenticated session created in the preceding five minutes. It rejects active sessions and shares the timer write lock. In a single database transaction it removes the Auth user and cascades that user's application data. A retry from the same signed subject can confirm prior deletion. Outstanding JWTs cannot use protected account functions or read owned rows after Auth session removal.
- Confirmed deletion clears account-scoped caches and signs out the current browser. Guest settings and progress remain. Other devices are denied access when they next contact the server. An offline device can retain its previous browser cache until it reconnects or its user clears site data.
- The public [privacy page](https://flodoro.app/privacy) documents browser storage, optional PostHog, Netlify hosting, account data, feedback, and deletion. Production backup retention, operational logs, processor terms, and the privacy contact require owner review against the actual hosted configuration.

## Membership and abuse controls

- The only plans are `free` and `plus`. Use server-side expiry and role-restricted writes. A canceled membership remains usable through its paid-through date. Expired and revoked memberships return to free capabilities.
- A future trusted payment event handler must verify the provider signature, deduplicate provider events, resolve the server-owned customer-to-account mapping, and call the private membership writer. There is no checkout or browser-accessible premium grant.
- Netlify preserves CSP, anti-framing, MIME sniffing protection, a restricted permissions policy, and a dedicated callback referrer policy. HTTPS API origins remain configurable. The hosted release gate is independent of provider signup and must be kept closed until delivery and rate limits are verified. See [production setup](PRODUCTION_SETUP.md).
- npm advisories for `cross-spawn` and `minimatch` were resolved by scoped lockfile updates. The npm audit for the updated lockfile reported zero known advisories. This check covers the npm registry advisories at test time.

See the [release report](BACKEND_RELEASE_REPORT.md) for run results and [schema](DATABASE_SCHEMA.md) for ownership and constraints.
