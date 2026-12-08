# Flodoro MVP scope

## Repository baseline

The working tree contains a React 19, TypeScript 6, and Vite 8 starter. `src/App.tsx` is placeholder UI. Vite loads Tailwind CSS 4 and resolves `@/` to `src/`. The checked-in CSS defines neutral light and dark semantic tokens and loads Figtree. The theme provider defaults to the system theme and includes a starter single-letter shortcut.

`components.json` sets shadcn/ui to `base-maia`, Base UI, CSS variables, and the Hugeicons generator. The local UI files include Button, Card, Dialog, Input, Progress, Slider, Switch, Tabs, and Tooltip. Dialog currently imports Hugeicons. Use Lucide for new Flodoro iconography and review the generated icon configuration during implementation so product controls use one family. Motion, Lucide, and Vitest are already declared in the working tree and present in `node_modules`. The manifest has no test script, and the starter has no test files.

## Work timer

| Rule | Beta behavior |
| --- | --- |
| Default | Draw uniformly from every integer minute from 25 through 55, inclusive. |
| Custom range | Accept whole-minute bounds from 1 through 240. The minimum must be at most the maximum. Custom replaces the default and may extend in either direction. Include a **Use default range** action. |
| Selectable durations | Every integer minute within the inclusive bounds is eligible. Equal bounds give one possible result through the same draw. Explain validation inline and keep the last valid saved range until a valid save. |
| Draw and reveal | Draw when the user prepares a work session. Render the exact duration before enabling **Start focus**. A reroll draws uniformly from the full range and may repeat the current duration. Saving a different range while a draft is open triggers a fresh draw. Refresh preserves the draft duration. |
| Start | Snapshot the ID, exact displayed duration, pause mode, mission, scene, and selected cosmetic. Do not reroll on Start. A focus session and a break cannot overlap. |
| Pausable (default) | Allow pause and resume without a usage limit. Pause freezes the exact remaining milliseconds. Resume builds a new deadline from that remainder. Confirming **Reset** returns to the same original duration and leaves the session paused. A running timer continues across backgrounding or reload. |
| Unpausable (opt-in) | Show the chosen mode before Start and during focus. Omit Pause, Resume, and Reset. Continue across backgrounding or reload. Keep **End session** available. |
| Completion | When remaining time reaches zero, resolve to Completed. Reconcile time before applying Pause or confirming early exit. If the deadline has been reached at that point, completion takes precedence. |
| Early exit | Offer **Keep session** and **End session** in a confirmation. Opening the dialog preserves the current running or paused state. Confirming before expiry ends the session with zero new XP, keeps all earned progress, and shows a neutral result. |

The selected duration and pause mode stay fixed after Start. Format the visible countdown as minutes and seconds, using hours when needed. Round remaining seconds up for display so zero appears only when the timer has expired.

### Optional breaks

Offer **5–15-minute earned timed breaks** from the lobby and after focus completion when the Rest Credit balance covers the chosen duration. The user confirms a displayed price. Breaks are pausable and use the same deadline and reload behavior. Allow **End break** directly. Ending and expiry show a short result with **Done** to return to the lobby. Breaks grant no awards and leave the work range unchanged. A Special Rest token separately opens the 20-minute Lakeside Retreat. [Rest Economy](REST_ECONOMY.md)

Each completed focus minute adds one Special Rest Progress point. Every 100 points awards one Special Rest token and carries the remainder forward. Confirming a 20-minute Lakeside Retreat spends one token. A user may save it for a later visit. Ordinary timed breaks use Rest Credits. [Rest progression and recovery](EXPERIENCE_ENHANCEMENTS.md)

The timer saves the completion result, reward receipt, and updated progression in one transaction. The receipt stays with the unacknowledged result. Awarded session IDs prevent repeat grants. Progress starts when reward tracking becomes available because earlier versions stored no completion ledger.

## Novelty and progression

- Ten atmospheric missions are paired with Enchanted Forest, Moonlit Observatory, and Cloud Workshop. Mission prompts are suitable for any task. The preferred environment constrains automatic selection. Direct choice allows any pairing.
- Automatic selection avoids the most recently started mission first and the environment when possible. Only a successful work start updates that history. The timer snapshot saves the chosen IDs in the same write as Start. A sole eligible mission can repeat, and an empty pool falls back to Open Journey.
- **Skip animation** and **Reveal again** settle or replay the same draw. **Reroll** draws the duration again and keeps the mission and scene. **Choose directly** saves the preference for future drafts and leaves any rolled duration untouched. Quiet mode, reduced motion, and the reveal toggle all support instant presentation.
- Focus scenes add restrained details at elapsed milestones. Quiet mode keeps the background static. A stable completion message provides a little closure after the timer elapses.
- Award **10 XP plus 1 XP per completed focus minute**. A 25-minute focus earns 35 XP. Pausing and resetting leave the original duration as the basis for the award. Breaks and early exits grant zero XP.
- Start at Level 1 with 0 XP. Level 2 requires 100 total XP, Level 3 requires 250, and Level 4 requires 450. Each successive level requires 50 more XP than the preceding level. Show progress toward the next level in the lobby, result, and collection.
- Unlock five free keepsakes. Pressed Fern unlocks on the first completed focus, Brass Lantern at 100 XP, Window Prism on the third completed focus, Pocket Compass at 250 XP, and Harbor Pennant on the seventh completed focus. The collection shows every threshold. Reaching multiple milestones unlocks all eligible keepsakes automatically.
- Keep one cosmetic slot on the scene frame. Equipping or clearing a keepsake persists locally. The completion acknowledgment, XP count, level transition, and keepsake reveal are brief and skippable. Done and breaks are available as soon as the result appears.
- Ambient sound is off by default. On gesture, an active timer can use the environment's suggested sound or an independent override. Preferences includes mute, volume, and silence. Quiet mode keeps the stage still and muted.

## Proposed architecture

| Layer | Responsibility |
| --- | --- |
| React app | One Vite entry point. The timer reducer uses idle, ready (revealed draft), running, paused, and completed states. Completed distinguishes elapsed sessions and early exits. Work and break sessions are tagged separately. |
| Timer and rules | Pure TypeScript for range validation, bounded random selection, transitions, XP, and milestones. Supply time and RNG as inputs for deterministic Vitest coverage. Use UI ticks to refresh the display and reconcile expired sessions, including on load, focus, and visibility changes. |
| Clock | Store an absolute epoch deadline while running and the remaining milliseconds while paused. Compute remaining time from the clock and bound it by the starting remainder for the current run. A suspended or closed page resolves the elapsed deadline on return. Device clock changes can affect timing. [HTML timer behavior](https://html.spec.whatwg.org/multipage/timers-and-user-prompts.html#timers) |
| Persistence | Use a versioned localStorage snapshot with settings, progress, the revealed draft or started session, and the last started selections. Restore drafts on reload. When completing, verify the active session ID and persist its terminal result and XP together in one update. Stale or duplicate actions for a terminal session are no-ops. |
| Same-browser tabs | Serialize shared updates with a short same-origin Web Lock around read, validate, and write. Use storage events to refresh other tabs. Read current state before committing commands so two tabs cannot start overlapping sessions or award XP twice. Public beta uses HTTPS. [Web Locks API](https://www.w3.org/TR/web-locks/) |
| Presentation | Reuse Base UI and Maia primitives, Tailwind tokens, and the theme provider. Use Motion for optional one-shot transitions and Lucide for new product icons. Keep scene and reward metadata in a small typed local catalog. |
| Delivery | Serve the static Vite build from a stable origin. Add a secondary **Feedback** link to a configured form that works without an account or email prompt. Send no app data in the link. Keep timer and feedback availability independent. |
| Research | Show **Discover Your Focus Style** in Preferences when a published questionnaire URL is configured and no timer is active. The external provider owns the form and its confirmation. |

Persist on accepted transitions rather than on every display tick. Validate stored data by section and restore valid sections when another is damaged. Leave an unreadable or unknown-version snapshot intact and use in-memory defaults when it cannot be safely interpreted. If storage or coordinated writes are unavailable, continue in one tab in memory and state that new changes are temporary. After a mid-session write failure, make clear that the last saved state may return on reload. Cover the existing theme provider's storage access in the fallback.

The beta supports optional, consent-gated analytics with a small set of lifecycle events. A default build collects no analytics. See [the event contract and measurement limits](ANALYTICS.md).

## Exclusions and tradeoffs

- Exclude accounts, email collection, cloud sync, backend, database, subscriptions, payments, AI, and monetized or randomized reward inventory.
- Exclude task notes, extended reports, streaks, leaderboards, social features, a PWA, and offline installation. The collection includes recent focus history. Optional completion alerts are available while the app can execute.
- Prefer the existing Vite application, React state, and Motion. Next.js, Redux, a heavier animation framework, and a separate routing layer are outside this scope.
- The random draw always uses the active range. A range with equal bounds returns its only eligible duration.
- A fixed base and a linear duration component explain each award on the result screen. Deterministic keepsake milestones keep the progress promise visible. Same-origin persistence ties saved progress to the browser profile and site origin.

## Public beta acceptance

- [ ] A clean browser opens the HTTPS site straight to Ready. At least four of five first-use usability participants can reveal a mission, state its duration, and start without coaching.
- [ ] Vitest covers inclusive endpoints, uniform integer selection, invalid and equal bounds, default restoration, reroll repeats, draft recovery, mode locking, exact pause/resume, expiry vs. early exit, work/break isolation, and duplicate completion commands.
- [ ] Manual checks verify backgrounding, sleep or tab suspension, reload before and after expiry, restoration of a paused timer, and recovery of an unacknowledged result with one XP grant. Competing starts and terminal actions in two tabs resolve to one session and one outcome.
- [ ] A completed 25-minute focus earns 35 XP. Lifetime XP and session count unlock the specified keepsakes. Levels, equipped cosmetic, settings, and last started choices persist after reload. Early ends and breaks preserve the prior XP and collection.
- [ ] The automatic reveal avoids the last started mission and scene. Users can skip animation, choose both items directly, and reroll duration independently. Active focus stays still with no progress prompts or autoplay.
- [ ] Verify the full loop with keyboard only, visible focus, labeled controls, dialog Escape and focus restoration, and a screen reader. Announce state changes, with no announcements on individual ticks. Test both motion controls and verify a static result and reveal.
- [ ] Verify current desktop Chromium, Firefox, and Safari, plus Android Chrome and iOS Safari. At 375 CSS pixels, in landscape, and at 200% browser zoom, primary actions remain reachable without horizontal scrolling. Primary touch targets are at least 44 × 44 CSS pixels. Verify 4.5:1 normal text and 3:1 large text and meaningful non-text controls across scenes and themes.
- [ ] Test storage denied, malformed data, and a failed write. The timer remains usable with an honest persistence message. Configured feedback works without requesting email. Analytics is off until consent and can be disabled at any time. The core experience requires no account or purchase.
- [ ] Production build, lint, and Vitest checks pass. Smoke-test the deployed build from first reveal through completion and reload.
