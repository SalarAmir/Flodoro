# Flodoro landing and Focus Style

## Routes

| Route | Experience |
| --- | --- |
| `/` | Public landing, sample mission, selectable worlds and ambient preview, and direct app access |
| `/onboarding` | Optional nine-question Focus Style journey |
| `/app` | Existing timer, settings, progression, and collection |

Flodoro uses internal links and browser history for navigation. Netlify rewrites the two application paths to the Vite entry point. The public route is canonical and remains the only sitemap entry. A running or paused session, or a result awaiting acknowledgement, opens the app when the user reaches another route. The timer store and its existing snapshot schema remain shared across routes. [Netlify rewrites](https://docs.netlify.com/manage/routing/redirects/rewrites-proxies/)

The public sample uses the production whole-minute draw function with the default bounds. It has no countdown, persistence, or rewards. The world and audio previews are local to the landing page. Audio starts on request and stops when the preview unmounts.

## Questionnaire and profile

The [nine approved questions](EXPERIENCE_ENHANCEMENTS.md#nine-single-choice-questions) appear one at a time. Back retains selected answers within the flow. Continue requires a selection, and Skip for now goes directly to the app. Refresh or leaving the route discards the answers in memory. A separate local key, `flodoro:onboarding`, saves only `{"version":1,"status":"completed"}` or `{"version":1,"status":"skipped"}`. The app's Clear local data action also removes that key.

The profile is derived from the preferred session answer. 15–25 minutes maps to The Spark, 25–40 to The Free Spirit, 40–55 and 55–75 to The Deep Diver, and Surprise me to The Explorer. The result also repeats selected atmosphere, pause preference, and sidekick answers. The mapping is descriptive and has no path into timer preferences, mission choice, appearance, or rewards. The animation lasts about 2.4 seconds, can be skipped, and is omitted when reduced motion is enabled.

**Reveal my first mission** opens the app and prepares a randomized draft when the lobby is idle. Existing drafts and active sessions are preserved. The timer starts only after the visitor sees the duration and confirms Start focus.

## Research submission

The questionnaire runs locally with no provider credentials or configuration. The previous optional Tally share link has been retired so the same answers are entered once. The existing feedback link is a separate, optional form.

A future research integration can send a minimal answer-only payload from the completed questionnaire to a configured, approved submission endpoint after explicit consent. Use a provider-supported endpoint or a server-side adapter, keep secrets out of `VITE_` variables, verify provider acknowledgement, and document retention before enabling it. An alternative is to use the hosted form as the entire questionnaire and redesign the local profile handoff. Tally's share URL opens a form and its documented API manages data and reads submissions. Adding query parameters to an external URL would expose the answers to URL handling and logs. [Tally API](https://tally.so/help/api) · [Tally completion redirects](https://tally.so/help/redirect-on-completion)

Analytics uses the existing optional consent controls. It can record milestones and CTA destinations. Answers, archetypes, and selected preferences stay outside the event payload. [Analytics contract](ANALYTICS.md#event-contract)

## Verification

- TypeScript, ESLint, all 94 Vitest tests, and the production build passed.
- Playwright Chromium covered 320, 390, 768, 1024, and 1440 CSS pixels across the landing and app flows. The checks included native audio preview, direct URLs and refresh, keyboard answer selection, Back, skip, completion, normal and reduced-motion reveal, and the first randomized draft.
- A returning user retained an earned focus completion, Rest Progress, a one-minute custom range, and their existing pause policy after selecting different answers. A paused session remained intact when visiting the onboarding URL.
- Intercepted PostHog requests contained the expected milestones under one document ID after opt-in. The test recorded zero pre-consent sends and no answer or profile fields. Netlify routing is configured for deployment, and verification used the local production build.
