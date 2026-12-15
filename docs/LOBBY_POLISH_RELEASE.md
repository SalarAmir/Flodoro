# Flodoro lobby polish release

Released on 16 December 2026 at 01:03 in Bucharest.

- Production lobby is [flodoro.app/app](https://flodoro.app/app).
- Release commit is [eec4a02b802575dd28ce01eeada55f285b0f982b](https://github.com/SalarAmir/Flodoro/commit/eec4a02b802575dd28ce01eeada55f285b0f982b) on `main`.
- GitHub Actions completed successfully. [Verify Flodoro run](https://github.com/SalarAmir/Flodoro/actions/runs/49669637563)
- Netlify published the exact commit above and returned `ready` in the production context. [Netlify production deploy](https://app.netlify.com/projects/flodoro/deploys/6b21c71875e4e5f49f293e20)

## What changed

- The shorter introduction occupies a shared row above the two cards. The cards use a stretching grid on desktop. Start focus remains below the task, duration range and pause settings.
- The illustrated die lifts during the first 150 ms, cycles through decorative whole-minute values, settles, and highlights the stored result at 940 ms. The full sequence takes about 1,080 ms and runs alongside the mission envelope. Reroll runs the die sequence on its own. Replay and Skip use the current draft. Quiet mode and reduced motion show the result immediately. The die is silent.
- The timer store supplies the final result and continues to use every whole minute in the selected range. A ready draft survives refresh, including during an animation. Screen readers receive the final value through the timer status.
- New visits use dark appearance from the HTML document. Existing Light, Dark and System settings still apply. The generated public documents use the same initial appearance and retain their existing content.

## Files changed

| Area | Files |
| --- | --- |
| Lobby layout and animation | `src/App.tsx`, `src/components/flodoro/lobby.tsx`, `src/flodoro.css`, `src/lib/duration-reveal.ts`, `src/lib/novelty.ts` |
| Appearance | `index.html`, `src/lib/settings.ts`, `src/main.tsx`, `src/public/PublicPage.tsx` |
| Regression coverage | `src/lib/duration-reveal.test.ts`, `src/lib/novelty.test.ts`, `src/lib/settings.test.ts`, `src/lib/timer-store.test.ts` |

## Verification

- Installed 392 packages from the lockfile with Node 24.24.0 using the offline npm cache. ESLint, TypeScript, all 139 Vitest tests across 16 files, and the production build passed.
- Playwright checked the normal and expanded range layouts at 1440, 1024, 768, 390 and 320 px on the live site. At 1440 px, the card tops were about 236 px apart before the release. Both top and bottom edges aligned exactly at 1440 and 1024 px afterward. The cards stacked at the other widths, with no horizontal overflow.
- Browser checks covered keyboard reveal, Skip, animation replay without a draw, one saved roll under repeated clicks, range changes, invalid and equal bounds, navigation cleanup, duration recovery, and starting the displayed result. Running and paused refresh recovery passed. XP and Rest Credits were awarded once. A 20-minute Special Rest used one token, preserved XP and ordinary credits, and recovered in the same environment after refresh.
- Tests covered dark first paint with JavaScript disabled on the homepage, lobby and public random timer. Saved Dark, Light and System preferences, keyboard focus restoration, both system and explicit reduced motion, and direct environment selection passed. Across the three focus environments in both appearances, sampled setup text contrast was at least 6.88:1, and the focus ring measured at least 6.44:1 against the card surface.
- The SEO audit passed against the local production build and live origin. Both runs verified 14 canonical documents, 30 internal link targets and six images. App and onboarding noindex directives, public metadata, sitemap, robots, IndexNow verification and genuine 404 responses stayed intact.
- The live homepage and a representative guide rendered on mobile. The public random timer randomized, started and paused. The published IndexNow key matched the build, with no new submissions.
- Playwright captures include the pre-release desktop lobby, the updated desktop and mobile lobby, the moving die, expanded custom ranges, completion and the live mobile Rest Retreat.

## Lighthouse

These are paired mobile lab runs on the production origin. Accessibility and SEO scored 100 on both pages in both runs. Cumulative layout shift was zero. Best Practices stayed at 93.

| Page | Performance before → after | Largest contentful paint before → after |
| --- | ---: | ---: |
| Homepage | 48 → 53 | 3.3 s → 3.4 s |
| Random Pomodoro Timer | 56 → 62 | 2.4 s → 2.3 s |

Lab total blocking time remains high at 1.89 seconds on the homepage and 4.34 seconds on the public random timer. These samples do not measure real-user performance.

## Limits

- Browser verification used Chromium at desktop and mobile viewport sizes, with keyboard and accessibility-tree checks. Physical mobile devices and external screen readers were outside this pass.
- The existing Netlify badge can produce a browser CSP warning from its own inline helper. The application flows had no other console errors. The production security policy was preserved.
- Baseline UI, shadcn, Context7, Playwright and Netlify were available for this release. UI/UX Pro Max, 21st.dev Magic MCP and Chrome DevTools MCP were unavailable.
