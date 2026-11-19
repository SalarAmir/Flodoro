# Flodoro MVP scope

## Repository baseline

The working tree contains a React 19, TypeScript 6, and Vite 8 starter. `src/App.tsx` is placeholder UI. Vite loads Tailwind CSS 4 and resolves `@/` to `src/`. The checked-in CSS defines neutral light and dark semantic tokens and loads Figtree. The theme provider defaults to the system theme and includes a starter single-letter shortcut.

`components.json` sets shadcn/ui to `base-maia`, Base UI, CSS variables, and the Hugeicons generator. The local UI files include Button, Card, Dialog, Input, Progress, Slider, Switch, Tabs, and Tooltip. Dialog currently imports Hugeicons. Use Lucide for new Flodoro iconography and review the generated icon configuration during implementation so product controls use one family. Motion, Lucide, and Vitest are already declared in the working tree and present in `node_modules`. The manifest has no test script, and the starter has no test files.

## Work timer

| Rule | Beta behavior |
| --- | --- |
| Default | Draw uniformly from 25, 30, 35, 40, 45, 50, and 55 minutes. |
| Custom range | Use the positive multiples of five within the inclusive bounds. Bounds are required positive whole minutes, the minimum must be at most the maximum, and both bounds must be representable in safe millisecond deadline arithmetic. Custom replaces the default and may extend in either direction. Include a **Use default range** action. |
| Selectable durations | Reject ranges with zero candidates or a single candidate. A singleton would let the user configure a fixed duration. For example, 12–24 yields 15 or 20, 21–24 yields none, and 16–22 yields only 20. Explain the rule inline and keep the last valid saved range until a valid save. |
| Draw and reveal | Draw when the user prepares a work session. Render the exact duration before enabling **Start focus**. A duration reroll draws uniformly from the other eligible candidates. A new draft may repeat a previous session's duration. Saving a different range while a draft is open triggers a fresh draw and shows the new value. |
| Start | Snapshot the ID, exact displayed duration, pause mode, mission, scene, and selected cosmetic. Do not reroll on Start. A focus session and a break cannot overlap. |
| Pausable (default) | Allow pause and resume without a usage limit. Pause freezes the exact remaining milliseconds. Resume builds a new deadline from that remainder. Confirming **Reset** returns to the same original duration and leaves the session paused. A running timer continues across backgrounding or reload. |
| Unpausable (opt-in) | Show the chosen mode before Start and during focus. Omit Pause, Resume, and Reset. Continue across backgrounding or reload. Keep **End session** available. |
| Completion | When remaining time reaches zero, resolve to Completed. Reconcile time before applying Pause or confirming early exit. If the deadline has been reached at that point, completion takes precedence. |
| Early exit | Offer **Keep session** and **End session** in a confirmation. Opening the dialog preserves the current running or paused state. Confirming before expiry ends the session with zero new XP, keeps all earned progress, and shows a neutral result. |

The selected duration and pause mode stay fixed after Start. Format the visible countdown as minutes and seconds, using hours when needed. Round remaining seconds up for display so zero appears only when the timer has expired.

### Optional breaks

Offer **5, 10, and 15-minute breaks** from the lobby and after successful focus completion. Starting a break is explicit. Breaks are pausable and use the same deadline and reload behavior. Allow **End break** directly. Both ending and expiry show a short break result with **Done** to return to the lobby. Breaks never grant XP, change the work range, or start a work timer.

The timer phase saves one terminal result per session ID. Reward accounting is scheduled for a later phase and should use the same completion transaction.

## Novelty and progression

- Ship four interchangeable activity prompts: Quiet Survey, Lantern Watch, Field Notes, and Supply Run. Ship three illustrated environments: Greenhouse, Window Study, and Harbor at Dusk. Any mission can use any scene.
- Automatic selection excludes the mission and scene from the most recently started work session, including a session ended early. On first use the whole catalog is eligible. Save the last started choices locally. Direct selection may repeat either item. Abandoned drafts and breaks do not update the last started choices.
- In surprise mode, the reveal can be skipped on demand. **Choose directly** opens labeled mission and scene choices and persists the direct-choice preference for future drafts. Use the last started choices as defaults in this mode, with Quiet Survey and Greenhouse as first-use defaults. Choosing either item leaves the rolled duration untouched.
- Award **10 XP per completed work session**. Start at Level 1 and advance a level every 30 XP. Show current level, progress within the level, and the next available cosmetic milestone on Ready or in the collection. Breaks and early exits grant zero XP.
- Unlock three displayable keepsakes at 10, 30, and 60 XP. Use a single cosmetic slot on the scene frame and let users equip or clear a keepsake from the collection. Unlocks require no claim action. A small rotating set of completion illustrations or warm messages provides additional variety with identical XP and next actions.

## Proposed architecture

| Layer | Responsibility |
| --- | --- |
| React app | One Vite entry point. The timer reducer uses idle, ready (revealed draft), running, paused, and completed states. Completed distinguishes elapsed sessions and early exits. Work and break sessions are tagged separately. |
| Timer and rules | Pure TypeScript for range validation, bounded random selection, transitions, XP, and milestones. Supply time and RNG as inputs for deterministic Vitest coverage. Use UI ticks to refresh the display and reconcile expired sessions, including on load, focus, and visibility changes. |
| Clock | Store an absolute epoch deadline while running and the remaining milliseconds while paused. Compute remaining time from the clock and bound it by the starting remainder for the current run. A suspended or closed page resolves the elapsed deadline on return. Device clock changes can affect timing. [HTML timer behavior](https://html.spec.whatwg.org/multipage/timers-and-user-prompts.html#timers) |
| Persistence | Use a versioned localStorage snapshot with settings, progress, the active session or unacknowledged result, and the last started selections. Discard unstarted drafts on reload. When completing, verify the active session ID and persist its terminal result and XP together in one update. Stale or duplicate actions for a terminal session are no-ops. |
| Same-browser tabs | Serialize shared updates with a short same-origin Web Lock around read, validate, and write. Use storage events to refresh other tabs. Read current state before committing commands so two tabs cannot start overlapping sessions or award XP twice. Public beta uses HTTPS. [Web Locks API](https://www.w3.org/TR/web-locks/) |
| Presentation | Reuse Base UI and Maia primitives, Tailwind tokens, and the theme provider. Use Motion for optional one-shot transitions and Lucide for new product icons. Keep scene and reward metadata in a small typed local catalog. |
| Delivery | Serve the static Vite build from a stable origin. Add a secondary **Feedback** link to a configured form that works without an account or email prompt. Send no app data in the link. Keep timer and feedback availability independent. |

Persist on accepted transitions rather than on every display tick. Validate stored data by section and restore valid sections when another is damaged. Leave an unreadable or unknown-version snapshot intact and use in-memory defaults when it cannot be safely interpreted. If storage or coordinated writes are unavailable, continue in one tab in memory and state that new changes are temporary. After a mid-session write failure, make clear that the last saved state may return on reload. Cover the existing theme provider's storage access in the fallback.

Future aggregate analytics can use coarse lifecycle events such as reveal, start, completion, and early exit. Beta needs no analytics SDK, identifiers, endpoint, or event dispatch. Revisit collection and privacy requirements before adding it.

## Exclusions and tradeoffs

- Exclude accounts, email collection, cloud sync, backend, database, subscriptions, payments, AI, and monetized or randomized reward inventory.
- Exclude tasks or notes, histories and reports, streaks, leaderboards, social features, background notifications, sound, a PWA, and an offline install flow. A closed app can resolve an elapsed deadline on return. It provides no alert while closed.
- Prefer the existing Vite application, React state, and Motion. Next.js, Redux, a heavier animation framework, and a separate routing layer are outside this scope.
- A two-candidate range guarantees a different reroll and still lets a user steer to either option by rerolling. This is intentional pre-start agency. A fixed-duration setting is excluded.
- Flat XP makes the loop legible. A small fixed catalog and deterministic unlocks limit the content burden and keep the progress promise visible. Same-origin persistence keeps launch simple and ties saved progress to the browser profile, device, and site origin.

## Public beta acceptance

- [ ] A clean browser opens the HTTPS site straight to Ready. At least four of five first-use usability participants can reveal a mission, state its duration, and start without coaching.
- [ ] Vitest covers endpoint eligibility, off-grid bounds, invalid and singleton ranges, default restoration, reroll exclusion, mode locking, exact pause/resume, expiry vs. early exit, work/break isolation, and duplicate completion commands.
- [ ] Manual checks verify backgrounding, sleep or tab suspension, reload before and after expiry, restoration of a paused timer, and recovery of an unacknowledged result with one XP grant. Competing starts and terminal actions in two tabs resolve to one session and one outcome.
- [ ] A completed work session earns 10 XP. The first, third, and sixth completions unlock the specified keepsakes. Levels, equipped cosmetic, settings, and last started choices persist after reload. Early ends and breaks preserve the prior XP and collection.
- [ ] The automatic reveal avoids the last started mission and scene. Users can skip animation, choose both items directly, and reroll duration independently. Active focus stays still with no progress prompts or autoplay.
- [ ] Verify the full loop with keyboard only, visible focus, labeled controls, dialog Escape and focus restoration, and a screen reader. Announce state changes, with no announcements on individual ticks. Test both motion controls and verify a static result and reveal.
- [ ] Verify current desktop Chromium, Firefox, and Safari, plus Android Chrome and iOS Safari. At 375 CSS pixels, in landscape, and at 200% browser zoom, primary actions remain reachable without horizontal scrolling. Primary touch targets are at least 44 × 44 CSS pixels. Verify 4.5:1 normal text and 3:1 large text and meaningful non-text controls across scenes and themes.
- [ ] Test storage denied, malformed data, and a failed write. The timer remains usable with an honest persistence message. The feedback link works anonymously without requesting email. No account, analytics, or purchases appear in the launch experience.
- [ ] Production build, lint, and Vitest checks pass. Smoke-test the deployed build from first reveal through completion and reload.
