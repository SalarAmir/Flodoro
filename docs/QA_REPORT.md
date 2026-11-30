# Flodoro pre-deployment QA

Review date: 2026-11-19

## Deployment recommendation

**Go for HTTPS staging. No-go for public launch until hosted verification is complete.** The tested Chromium flows have no known blocking defects. Before widening access, verify the deployed build on Firefox, Safari, physical Android and iOS devices, and with a screen reader. Use the launch checklist for any configured PostHog project and feedback form. The core can be deployed to staging with both integrations absent. [Public beta checklist](PUBLIC_BETA.md#launch-verification)

## Testing summary

| Area | Verified coverage |
| --- | --- |
| First use | Fresh browser opened straight to the lobby. The default 25–55 minute range was visible. Entered a task, revealed a mission and duration, rerolled, started, completed, received XP and a keepsake, took a break, and returned to the lobby. No account or tutorial was required. |
| Randomized ranges | The policy follow-up verified 31 default outcomes with evenly sized RNG buckets in Vitest. Playwright exercised 25, 26, and 55 minutes, custom endpoints at 61 and 64, equal bounds at 37, invalid inputs, and draft and active recovery. [Current range policy](MVP_SCOPE.md#work-timer) |
| Pause, resume, and reset | Pausing held the exact remaining time through elapsed wall time and refresh. Resume continued that time. Reset restored the original roll and left it paused with the same session ID. For unpausable work, the reducer rejected pause, resume, and reset. The browser omitted those controls, kept the mode after refresh, caught up after switching tabs, and allowed a confirmed early exit. |
| Deadline and recovery | Browser clock jumps exercised running, paused, elapsed, and reopened sessions. A Chromium lifecycle freeze/thaw plus a wall-clock jump simulated suspension. A rapid double-click on Start produced one running session. Two same-origin tabs resolving the deadline produced one completed result, one XP award, and one history entry. Reloading the result preserved the receipt. A quota-denied browser still completed a session in memory and showed the storage warning. |
| Novelty and rewards | Skipped the reveal, replayed and skipped it again, and confirmed the same mission and duration. Verified a preferred scene, a visible environment milestone, quiet mode, and reduced motion. Subsequent work avoided the previous mission with a full pool. Verified the XP formula, level thresholds, keepsake unlock, and equipment persistence. Early exit preserved XP and the equipped keepsake. Breaks stayed out of focus history. |
| Analytics and feedback | Mocked interception exercised all ten events. Verified zero analytics with missing configuration, before opt-in, after decline, after withdrawal, and when a saved grant belonged to a different destination. Verified one page-open event per document, exact range and mode metadata, no task or focus session IDs, and a fresh analytics ID after reload. The configured feedback link opened a mocked external form with no referrer. It was absent without configuration. |
| Public UX | Checked Focus, Collection, Preferences, About and privacy, recovery and completion states. Confirmed the active focus view kept feedback and analytics prompts out. No unfinished premium, payment, account, or AI controls appeared. All completed sessions and rewards exercised in the browser belonged to the isolated test profiles. |

## Issues found and fixed

| Priority | Finding | Resolution |
| --- | --- | --- |
| High | An opt-in saved for an earlier PostHog deployment could authorize sending to a new project or host. | Bound affirmative choices to the ingestion endpoint, public project token, and disclosure revision. A missing or changed scope requires a new opt-in. A decline remains effective. Added a Vitest regression and tested legacy and mismatched grants in Chromium. |
| High | The standalone TypeScript command invoked `tsc --noEmit` against an empty solution project. The build checked both referenced projects, but the standalone command skipped them. | Pointed `npm run typecheck` to `tsc -b` so it checks the app and tooling projects. |
| Medium | A mobile first visit fetched a 510 kB JPEG. The build scanned unrelated workspace files for CSS utilities, and preferences and collection shipped in the initial entry. | Added responsive WebP sources and retained the JPEG fallbacks. Scoped Tailwind scanning to application source. Deferred the preferences controls and collection, with accessible loading states. |
| Medium | The countdown continued to request display work in hidden tabs. Six animated scene details rendered again every second despite changing only at milestones. | Kept the deadline reconcile scheduled while hidden and resumed display updates on visibility or focus. Memoized the environment on scene, motion policy, and discrete milestone. |
| Medium | Choosing an analytics option removed the focused button and left keyboard focus on the document body. | Moved focus to the persistent About and privacy control before applying the choice. Verified with Enter in the browser. |
| Low | Preferences switches had a roughly 34 px effective vertical target. The keepsake toggle changed its accessible name while reporting a pressed state. At narrow widths the break controls wrapped a single option onto its own row. | Extended switch hit areas beyond 44 CSS px without enlarging the visible track. Kept the equipment toggle name stable and let its pressed state communicate selection. Gave the break label its own row on the narrow result screen. |

## Browser and viewport coverage

The production preview was exercised through Playwright MCP in Chromium. At every requested width the checks visited the lobby, revealed draft, running focus, paused focus, completion and rewards, break, collection, preferences, and About and privacy. No horizontal overflow or page errors were observed in the tested states. Reveal, Start, and Pause measured 44, 48, and 44 CSS px high at every width.

| Width | Configuration and emphasis |
| --- | --- |
| 1440 px | Desktop split layout, typography, illustrations, dialogs, collection, and full flow. |
| 1024 px | Two-column fit, action spacing, and full flow. |
| 768 px | Stacked lobby, tablet fit, animated reveal and replay, preferred scene, quiet mode, and suspension simulation. |
| 390 px | Mobile emulation, portrait flow, mocked consent and feedback, and touch interaction. |
| 320 px | Narrow mobile emulation, timer legibility, focus and reward layout, custom ranges, reset, and two-tab recovery. |
| 844 × 390 px | Landscape mobile emulation with storage writes denied. |

## Automated checks

| Command | Result |
| --- | --- |
| `npm run typecheck` | Passed. Both referenced TypeScript projects checked. |
| `npm run lint` | Passed. |
| `npx --no-install vitest run` | 77 tests passed across five files. Baseline was 76. |
| `npm run build` | Passed. Vite’s 500 kB per-chunk size warning cleared. |

## Performance observations

Three cold Chromium mobile runs per build used a 390 px viewport, a local production preview, reduced motion, and 4× CPU throttling. Timing medians are indicative laboratory figures. Transfer sizes are encoded response bodies for the initial visit. The reveal metric uses an automated click-to-enabled-Start interval and includes Playwright’s polling overhead.

| Metric | Before | After |
| --- | ---: | ---: |
| Initial greenhouse artwork | 510 kB | 133 kB |
| Total initial response bodies | 718 kB | 336 kB |
| Initial JavaScript transferred | 167 kB | 169 kB |
| Largest minified JavaScript chunk | 511 kB | 340 kB |
| Minified CSS | 111 kB | 74 kB |
| Median largest contentful paint | 2.96 s | 2.75 s |
| Layout shift score | 0.055 | 0.055 |
| Median reveal-to-ready interval | 881 ms | 779 ms |

Initial transfer dropped by about 53%. Initial compressed JavaScript stayed close to its prior size despite code splitting. The final runs still recorded individual long tasks up to 885 ms under throttling. These measurements do not establish field responsiveness or INP. No persistent animation loop was found. Visible countdown updates follow second boundaries, while hidden work is scheduled around the deadline. Browser instrumentation observed zero `localStorage` writes during ordinary countdown ticks. The audited timers and event listeners have cleanup paths. No long-duration heap soak was run. [Tailwind source detection](https://tailwindcss.com/docs/detecting-classes-in-source-files)

## Accessibility findings

- Keyboard checks covered visible focus, opening and closing dialogs with Enter and Escape, focus return, the safe choice receiving initial focus in confirmation dialogs, reveal skipping, and reaching the result actions. Browser accessibility snapshots exposed the timer, remaining time, status, progress bars, labeled switches, and the reward region. The digits use `role="timer"` with live announcements off by default. State changes use a separate status region.
- Measured normal text pairs met 4.5:1 in both themes. Help text measured 6.68:1 light and 7.96:1 dark, and input boundaries measured 3.46:1 light and 4.08:1 dark. Timer status remained at 5.03:1 using the brightest possible scene pixel under the focus scrim. These are sampled pairs, with no claim of a full conformance audit. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- The motion preference provided a static reveal and completion. At 320 px, Done was available during the completion animation. Skipping moved keyboard focus to Done, and the three break choices fit on one row. Quiet mode removed scene details and suppressed the browser chime when sound was enabled. Checked that sound defaults off, that the switch works, and that a volume can be set. Audible playback and notification delivery on physical devices remain unverified. No rapid flashing was observed in the exercised animations.

## Outstanding verification and launch risks

- Run the hosted HTTPS smoke test on Firefox and Safari, physical Android and iOS devices, and at 200% browser zoom. A Chromium accessibility tree is a preliminary check. Validate announcements and focus with VoiceOver or NVDA. Confirm real sleep and wake behavior on at least one phone.
- Complete first-use usability checks with representative participants. This review used an isolated automated browser and a manual screen review. It did not measure whether four of five participants can start unassisted.
- If enabling analytics or feedback, verify live ingestion, client-IP and GeoIP settings, and anonymous form submission in staging. Validate the canonical URL and social preview with the live host. The browser intercepted test traffic and used no live provider. Retention remains unavailable because page IDs are ephemeral. [Analytics limits](ANALYTICS.md#measurement)
- Retest on a slower physical mobile device. Long tasks under CPU throttling remain a responsiveness risk. Browser storage eviction, private browsing, unavailable Web Locks, and manual device-clock changes retain the documented local-first limits. [Persistence limitations](PERSISTENCE.md)
