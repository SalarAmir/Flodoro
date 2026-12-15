# SEO Phase 2 content inventory

These pages are **indexable and included in the generated sitemap**. The SEO release report records their deployment and verification status. [Release report](SEO_RELEASE_REPORT.md)

| Route | Target cluster | Search intent | Interactive functionality | Related destinations |
| --- | --- | --- | --- | --- |
| `/random-pomodoro-timer` | random Pomodoro timer, random focus timer, variable interval timer | Use a timer with a randomly selected whole-minute duration | Set range, reveal, start, pause, resume, reset, end | Randomized Pomodoro guide, focus challenge, study timer |
| `/adhd-focus-timer` | ADHD-friendly focus timer, flexible Pomodoro alternative | Explore an adjustable routine and supportive controls | Mission challenge, countdown, optional audio preview | Flexible Pomodoro guide, random timer, rewards page |
| `/gamified-pomodoro-timer` | gamified Pomodoro, focus timer with rewards, study timer with XP | Try a mission reveal and understand the reward loop | Labeled reveal demo with no reward writes | Gamification guide, challenge tool, random timer |
| `/study-timer` | online study timer, aesthetic study timer, student focus timer | Run and plan a real revision block | One countdown, set length or random range, room selection | Schedule generator, calculator, study guide |
| `/tools` | free focus and study tools | Choose an immediate productivity tool | Directory of working tools | Study guide and focus timer |
| `/tools/pomodoro-calculator` | Pomodoro calculator, focus and break calculator | Work out what fits in a budget | Counts focus blocks, short and long breaks, and spare time with a timeline | Study generator, timer, study guide |
| `/tools/study-schedule-generator` | study schedule generator, study plan maker | Allocate time across subjects | Regenerate a bounded plan, copy or print | Study timer, calculator, study guide |
| `/tools/focus-challenge-generator` | focus challenge generator | Reveal and try a short themed focus task | Task category, range, environment, mission reveal/reroll, countdown | Gamified timer, random timer, flexible timer |
| `/blog` | focus and study guides | Find readable advice and worked examples | Illustrated article directory | Free tools and random timer |
| `/blog/what-is-a-randomized-pomodoro-timer` | how randomized Pomodoro works | Learn and compare with a repeatable experiment | Worked ranges and three-session experiment | Random timer, flexible guide, calculator |
| `/blog/why-pomodoro-doesnt-work-for-everyone` | Pomodoro alternatives, flexible focus intervals | Adjust a rigid routine to fit the task | Examples for interruptions, starting, and estimating | ADHD-friendly timer and random timer |
| `/blog/gamify-your-productivity` | gamify productivity, low-pressure rewards | Plan a simple feedback loop | Small-goal and reward experiment | Gamified timer and challenge generator |
| `/blog/build-a-study-schedule` | build a study schedule, revision schedule example | Follow a practical worked plan | 95-minute example, interruptions, practice testing | Study timer, schedule generator, calculator |

## Implementation decisions

- The original homepage remains indexable. `/app` and `/onboarding` keep their noindex policy. Put each public route in the [catalog](../../src/public/catalog.ts) so metadata, breadcrumb links, generated HTML, and the sitemap share the same route inventory. Every new page links to the full Flodoro experience.
- Articles use typed content blocks, a Flodoro byline, existing illustrations, related reading, and source links. The initial release date appears in the article and structured data.
- Standalone timers use the existing timer reducer, deadline and recovery helpers. They persist by route in tab-local session storage and never use the app’s progress store. The tab can refresh or sit in the background. A closed tab may discard its countdown. The study timer’s set-length mode is confined to this public utility.
- Public tools can send opt-in action metrics. Task descriptions and schedule contents stay on the device. Examples, instructions, links, and article content are readable before scripts load. [Event contract](../ANALYTICS.md#public-tools-and-acquisition)
- The calculator counts breaks between complete focus blocks, and its long-break settings replace the next short break at the chosen cadence. The study generator rotates numbered subjects and leaves time unallocated if another block will not fit. Those outputs are a plan based on the inputs.
- Defer `/chrome-extension`. The repository contains no extension build and no matching Chrome Web Store listing was verified. There is no placeholder, install link, or sitemap entry.
- Consolidate the evaluated 15-, 25-, and 50-minute utility pages into `/study-timer`. The same timer supports all three lengths and the study page gives a distinct use case for each. There are no duration-only routes or duplicate pages.

## Remaining content opportunities

- A study routine planner or exam preparation planner would need a multi-day workflow distinct from the current one-window schedule generator.
- A work/break ratio view could become an output on the calculator if useful. Publish a dedicated page only if it solves an additional planning problem.
- Random study sessions and focus-session randomization are already served by the study timer, random timer, and challenge generator. Measure those destinations before adding variations.
- Add an extension page when a verified, installable product and a permission disclosure exist.

## Verification

- Vitest passed 129 tests. TypeScript, ESLint, and the full production build passed.
- Playwright inspected the initial HTML for all 13 new routes and verified unique titles, one H1 each, canonical URLs, Open Graph tags, structured data and sitemap inclusion. The sitemap contains 14 URLs including the homepage. App and onboarding remain noindex.
- The Chromium browser checked every new route at widths of 320, 390, and 1440 CSS px. No horizontal overflow or application errors occurred.
- Playwright followed 17 distinct internal link targets from the sitemap pages. Each returned HTTP 200. The random timer also hydrated and accepted a duration roll with the current production Content Security Policy applied.
- In the browser, a 37-minute random countdown survived pause and reload, reset to its original length, and completed. A 15-minute standalone study block started and ended. The calculator used long breaks correctly. The study planner regenerated, copied the schedule, and invoked print. The mission generator revealed, rerolled, and started a countdown. The optional sound toggle worked. The existing app session was preserved across the public-tool checks.
