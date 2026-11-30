# Flodoro experience enhancements

## Rest Progress and Special Rest

[The Rest configuration](../src/lib/rest.ts) sets one point per completed focus minute, 100 points per token, and a 20-minute retreat. For completed sessions of 32, 41, and 38 minutes, the progression is 32 points, 73 points, then one saved token and 11 carried points. Completing 240 minutes at 11 points earns two more tokens and leaves 51 points. Only a successfully processed work completion adds points. Existing XP math is independent of this balance. Earlier snapshots start with zero Rest Progress and tokens. Their prior XP is retained.

The lobby and result show the balance. An award that crosses one or more thresholds displays a status message and a Motion stamp. The user can skip the celebration, leave, or save tokens without expiry. **Visit Rest Retreat** opens a confirmation. **Save for later** dismisses it and **Start Rest Retreat** redeems one token. A 5-, 10-, 15-, or 25-minute ordinary break is available without tokens from the lobby or a successful focus result.

The existing Web Lock and session award ID fence protect completion. The retreat uses a break session with `variant: "retreat"`. The token deduction, redemption counter, deadline, and scene are committed in the same localStorage write. An already-processed confirmation count is stale. A failed save leaves the token available and shows the storage notice. Refresh recovers the same countdown without a second deduction. Leaving the retreat early consumes the token used to enter, and normal break actions and lifetime XP remain available. [Persistence details](PERSISTENCE.md)

Work continues to draw uniformly from every integer minute in the active range, including both ends. The default is 25–55. Custom bounds allow 1–240 and equal bounds. A revealed draft and a started session retain their selected duration when reloaded.

## Mission and environment catalog

Existing scene and mission IDs are stable. The three existing scene IDs now serve the illustrated environments below. The retreat has a separate ID and is excluded from focus discovery and visual preference options. Older active sessions retain their IDs and use their environment's refreshed design. Unknown scenes use Enchanted Forest. Mission anti-repeat rules and direct mission/scene choice use the same discovery system.

| Environment | Scene ID | Automatic mission pool | Suggested sound |
| --- | --- | --- | --- |
| Enchanted Forest | `greenhouse` | Quiet Survey, The Fern Passage, The Glasshouse Key, Lantern Watch, Supply Run | Woodland rain |
| Moonlit Observatory | `study` | Field Notes, The Hidden Observatory, Lantern Watch, Moonlit Expedition | Quiet orbit |
| Cloud Workshop | `harbor` | Field Notes, Cloud Workshop, The Tidekeeper’s Post, Supply Run | Workshop breeze |
| Lakeside Retreat | `rest-retreat` | Special Rest | Lakeside hearth |

The [environment catalog](../src/lib/environments.ts) holds the art path, backdrop, solid UI surface, text colors, accent, scrim, decoration style, Motion timing, and suggested track. Four original SVG illustrations in `public/flodoro/` are served locally. All scenes share the same lobby, timer, and result layout. Details appear at existing 25%, 50%, and 75% milestones. Quiet mode hides those details. Reduced motion shows the milestone state without animation.

## Ambient sound and asset provenance

[Ambient playback](../src/lib/ambient.ts) synthesizes four original loops with the native Web Audio API. Each is a deterministic mono 16-second buffer generated locally on first play and cached in memory for the current page. There are no samples, downloaded sound files, third-party audio libraries, or audio network URLs. The waveform designs were authored for this project, with no external audio recording or separate third-party license. The vector scenes were also authored for this project.

Ambient sound ships off. The app requires a user gesture to arm it for an active timer. After reloading a running session, use **Play ambience** to start it again. Preferences stores **Play ambient sound**, **Mute ambience**, the volume slider, and either **Follow environment**, **Silence**, or a track override. Changing the sound preserves the scene. The app retires the previous source before starting another and ramps in the next track. Pause, hidden tabs, results, quiet mode, and unmount stop playback. One loop is active per playing page. The app handles unsupported, blocked, or failed audio by offering a retry without interrupting the timer. Completion alerts keep their own controls. The app measures durations independently of audio.

## Questionnaire

Title **Discover Your Focus Style**

Description **Help us understand how people like to focus. Your answers won't change your timer yet.**

The optional entry is in Preferences outside active timers. It links to one published external questionnaire in a new tab. Flodoro sends no task text, referrer, analytics ID, device ID, or answer data. The external provider handles responses for product research and confirms successful submissions. Flodoro displays no local submission confirmation and reads no answers.

### Publish the hosted form

1. In Tally or an equivalent provider, create one form with the title, description, and nine questions below. Add the privacy statement that participation is optional, answers are used for product research, and the named provider handles responses. Keep sign-in, email collection, sensitive information, and hidden identifier fields out of the form.
2. Use nine single-choice blocks. Group them into three pages of three questions, enable the provider's progress bar, and retain Next and Back. Keep auto-jump, partial-submission capture, and saved respondent answers off. Use the provider's built-in thank-you page for submitted responses. [Tally multi-page forms](https://tally.so/help/how-to-create-a-multi-step-form) · [Tally form settings](https://tally.so/help/form-settings) · [Tally single-choice behavior](https://tally.so/help/faq)
3. Publish the form and set `VITE_QUESTIONNAIRE_URL` to its HTTPS share URL without identifiers or prefills. Rebuild to expose the entry. With a blank or invalid value, Preferences omits it.
4. Verify the exact answer list, single-choice behavior, mobile layout, keyboard navigation, Back behavior, and exit without submission against the published form. Send one test response and verify the provider confirms it and receives only the selected answers. Production configuration and live submission remain unverified until a published URL is available.

### Nine single-choice questions

| # | Question | Options in order |
| --- | --- | --- |
| 1 | How long can you usually focus before wanting a break? | Under 15 minutes · 15–25 minutes · 25–40 minutes · 40–60 minutes · Over an hour · It changes every day |
| 2 | When do you generally feel most focused? | Early morning · Afternoon · Evening · Late night · No consistent time |
| 3 | What most often interrupts your work? | My phone or notifications · Boredom · Feeling tired · An overwhelming task · Random thoughts · Other people |
| 4 | What focus-session duration would you prefer? | 15–25 minutes · 25–40 minutes · 40–55 minutes · 55–75 minutes · Surprise me! |
| 5 | How long does an ideal break feel? | 5 minutes · 10 minutes · 15 minutes · 20+ minutes · Depends on the day |
| 6 | Which background atmosphere appeals to you? | Complete silence · Rain or nature · Café ambience · Soft instrumental music · Space or fantasy ambience |
| 7 | Which focus style sounds most appealing? | No pausing; give me a challenge · Pause whenever I need · Depends on the task |
| 8 | When it's time to work, your brain is usually... | 47 browser tabs open · A sleepy sloth · An overcaffeinated squirrel · A wizard who forgot the spell · Surprisingly cooperative |
| 9 | Choose your imaginary focus sidekick. | A mysterious owl · A tiny dragon · A caffeinated raccoon · A cloud with anxiety · A very professional frog |

## Configuration and privacy

Existing optional PostHog and feedback settings use the same gates. A completion that earns a token adds `special_rest_unlocked: true` to the existing completion event. Special Rest starts use `break_started` with `theme_id: rest-retreat`. Each work session generates its completion event at most once. The app sends no questionnaire activity, audio settings, or Rest token counts to analytics. App state never receives a questionnaire response. [Analytics contract](ANALYTICS.md)

The static build needs no audio host or new application service. Rest tokens rely on coordinated local writes. A browser that blocks storage or Web Locks can still use ordinary breaks. Physical audio output, screen-reader behavior, and physical mobile Safari remain part of hosted verification. Work, rest, and questionnaire test results are listed below.

## Verification

- Vitest passed 88 tests across six files. TypeScript, ESLint, and the production build passed. Coverage includes the 31 uniform default duration outcomes, custom and equal bounds, pause policy, session recovery, multiple token unlocks, stale and concurrent redemptions, failed storage writes, audio cleanup and failures, and missing or invalid hosted form URLs.
- Playwright Chromium exercised the lobby, reveal, all three focus environments, ordinary breaks, completion, 32 → 73 → 11 Rest Progress, one-token redemption, and retreat recovery at 1440 and 390 CSS px. It verified native Web Audio source starts and teardown, mute, volume, the override, and silence on reload until interaction. A separate 320 px check covered a 37-minute default draw, draft and active recovery, quiet mode, and an unpausable early exit with no reward. There were no application page errors in those flows.
- On the narrow result screen all four normal break controls fit together. Keyboard testing confirmed the completion celebration and retreat entrance could both be skipped. The retreat also rendered with normal motion and an unmocked clock. Its dark theme and the completed award were visually inspected on mobile, and the lobby was inspected on desktop.
- With a locally intercepted HTTPS destination, Playwright verified the questionnaire’s accessible link, exit by closing the tab, no referrer, unchanged timer and reward state, and absence during focus. Analytics remained off until consent and sent only the expected timer events afterward. The published form’s question controls, provider navigation, and confirmed submission await a real configured URL.

The phase is ready for staging. The [pre-deployment QA checklist](QA_REPORT.md#outstanding-verification-and-launch-risks) still applies to public release.

## Files changed in this phase

| Area | Files |
| --- | --- |
| State and configuration | `src/lib/timer.ts`, `timer-store.ts`, `rest.ts`, `rewards.ts`, `settings.ts`, `environments.ts`, `novelty.ts`, `ambient.ts`, `analytics.ts`, `beta-config.ts`, `browser-beta.ts`, `.env.example` |
| App and interface | `src/App.tsx`, `src/flodoro.css`, `src/components/flodoro/ambient-playback.ts`, `beta-footer.tsx`, `environment-details.tsx`, `lobby.tsx`, `preferences.tsx`, `primitives.tsx`, `rest-progress.tsx`, `session.tsx` |
| Original illustrations | `public/flodoro/enchanted-forest.svg`, `moonlit-observatory.svg`, `cloud-workshop.svg`, `lakeside-retreat.svg` |
| Tests | `src/lib/ambient.test.ts`, `analytics.test.ts`, `novelty.test.ts`, `timer-store.test.ts` |
| Documentation | `AGENTS.md`, `docs/PRODUCT_BRIEF.md`, `MVP_SCOPE.md`, `USER_FLOWS.md`, `DESIGN_SYSTEM.md`, `PERSISTENCE.md`, `ANALYTICS.md`, `PUBLIC_BETA.md`, `EXPERIENCE_ENHANCEMENTS.md` |
