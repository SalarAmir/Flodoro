# Flodoro public beta

Flodoro is a cozy focus timer with randomized work durations, illustrated missions, and local keepsakes. Visitors can reveal their duration and start a session immediately. Accounts and email collection are outside the beta.

## Build and configuration

Copy `.env.example` to `.env.local` to test locally, or set the same variables in the static hosting build environment. Rebuild after changes. All `VITE_` values are public in the delivered app or HTML. Keep private API tokens out of them.

| Variable | Value | When omitted or invalid |
| --- | --- | --- |
| `VITE_POSTHOG_KEY` | Public PostHog project token beginning `phc_`. | Analytics stays off. Both PostHog values must be valid. |
| `VITE_POSTHOG_HOST` | HTTPS origin of the project’s PostHog ingestion service, with no path, query, or credentials. Use the ingress for the project’s region or instance. | Analytics stays off. |
| `VITE_FEEDBACK_URL` | HTTPS URL of the beta feedback form, with no embedded credentials. | Flodoro hides the feedback action. |
| `VITE_QUESTIONNAIRE_URL` | HTTPS URL of the published Focus Style questionnaire. [Questions and setup](EXPERIENCE_ENHANCEMENTS.md#questionnaire) | Flodoro hides the questionnaire entry point. |
| `VITE_PUBLIC_URL` | Canonical HTTPS site origin. Netlify production sets it to `https://flodoro.app`. | Local titles and sharing text remain available. Canonical URL and absolute social-image metadata are omitted. |

Build with `npm run build` and serve `dist/` at the root of a stable HTTPS origin. Use `npm run preview` for a local production-build smoke test. Changing origins creates a separate browser storage area. [Deployment and official domain](DEPLOYMENT.md)

### PostHog

Use a dedicated beta project. Decide whether provider, region, retention, and disclosures suit the intended rollout before enabling collection. Set the project to discard client IP data and disable GeoIP enrichment. Keep replay, autocapture, identity profiles, integrations, and unrelated tracking scripts off. Flodoro makes direct requests to `/i/v0/e/` after opt-in. If the site sends a Content Security Policy, allow only the configured ingestion origin in `connect-src` when analytics is enabled. Review a real test event in a beta or staging project and verify the effective payload, location fields, and IP handling before rollout. [PostHog event capture](https://posthog.com/docs/product-analytics/capture-events) · [PostHog IP and storage controls](https://posthog.com/docs/privacy/data-storage)

Changing the analytics host or public project token requires a new opt-in. When the data collected changes materially, update the public disclosure and increment `ANALYTICS_CONSENT_VERSION` in `src/lib/browser-beta.ts` before deploying the change. Consent is stored in the current site’s local settings.

### Feedback form

Publish a form that works without sign-in or email. Give it a category choice for **Bug**, **Confusing interaction**, **Feature suggestion**, and **General impression**, with a description field. Provide the form host’s privacy information near submission and ask users to omit identifying or sensitive details. Test the anonymous flow using a clean browser profile. Count submissions in the provider and review common themes. Flodoro opens the form by request in a new tab, omits the referrer, and passes no user or session data. Feedback stays out of the active session and result flow.

## Launch verification

- [ ] Run `npx --no-install vitest run`, `npm run lint`, and `npm run build`.
- [ ] Smoke-test the actual HTTPS build in supported desktop and mobile browsers. Reveal and reroll a default and custom duration, reload while paused, test an unpausable session, and verify completion, a single XP award, and a break. See the [MVP acceptance criteria](MVP_SCOPE.md#public-beta-acceptance).
- [ ] Verify the lobby, collection, preference controls, and privacy copy with keyboard, small screens, system reduced motion, and both appearance themes. Confirm the configured feedback form opens and accepts a submission without an account or email.
- [ ] In a clean profile, inspect requests before consent, after Decline, after Allow, after withdrawal, and after clearing local data. Only consenting transitions should reach PostHog. Check that a blocked connection leaves the timer usable. See [analytics measurement and limitations](ANALYTICS.md).
- [ ] Inspect the deployed HTML title, favicon, and absolute social preview image. Link to the stable HTTPS site when inviting beta participants. Describe the randomized timer and illustrated missions accurately and avoid medical claims.

## Initial beta verification

- Vitest passed all 76 tests across five files. ESLint and the TypeScript/Vite production build passed. Vite reported a 511 kB minified main chunk (169 kB gzip), above its default 500 kB warning threshold.
- Playwright MCP checked the desktop Chromium lobby, About and privacy, empty collection, mission reveal, and paused session recovery with no analytics configuration. The browser made zero external requests. Escape closed the privacy dialog and restored focus to its trigger.
- At 375 CSS pixels in Chromium with touch emulation, dark mode, and reduced motion, Playwright verified the consent and feedback controls, privacy settings, custom range, reveal and reroll, both pause modes, early exit, recovery after expiry, keepsake unlock, and break. The lobby, dialogs, and focus screen fit the viewport. A local request intercept observed all ten event types, zero sends before consent or after withdrawal, a new page ID on reload, and no task text or session IDs. The feedback link and absolute social tags used example destinations for the test.
- Live PostHog ingestion, the production feedback form, and the deployed social preview still require verification with the operator’s configuration. The broader desktop and mobile browser matrix remains part of the launch checklist.

See the [pre-deployment QA report](QA_REPORT.md) for the latest verification and launch recommendation.
