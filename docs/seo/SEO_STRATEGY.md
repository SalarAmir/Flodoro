# Flodoro organic acquisition strategy

Start with people looking for a random focus timer, a random Pomodoro-style timer, or a gamified focus timer they can try immediately. Flodoro rolls a whole-minute duration from a range, reveals the result before Start, and lets users reroll or step away. The mission, illustrated room, and earned rewards give the experience a reason to exist beyond a conventional countdown. Flodoro is a flexible alternative to a preset Pomodoro cycle.

The homepage should answer three practical questions near the first interaction. What gets randomized, can I choose my own bounds, and how do I start? A free, account-free demo and a visible link to the timer suit that intent. Earned rest and local progress are proof of what the product does. Avoid presenting planned cloud sync or a browser extension as current functionality. Use plain descriptions of user controls for ADHD-related searches and avoid treatment or outcome claims. [Keyword research](KEYWORD_RESEARCH.md)

## URL architecture

| Route | Role | Publication |
| --- | --- | --- |
| `/` | Canonical public homepage and mission demo. Own random focus timer, random Pomodoro-style timer, and gamified focus timer intent. | Phase 1 |
| `/app` | Timer, preferred range and pause controls, rewards, rest, and collection. | Live utility with `noindex, follow` in this build |
| `/onboarding` | Optional local Focus Style question flow. | Live utility with `noindex, follow` in this build |
| `/random-pomodoro-timer` | Run a variable whole-minute countdown directly on the page. | Phase 2 candidate |
| `/adhd-focus-timer` | Try a lower-friction setup, optional sound, and a flexible challenge. | Phase 2 candidate |
| `/gamified-pomodoro-timer` | Preview a mission and understand the real reward loop. | Phase 2 candidate |
| `/study-timer` | Run a study block with a set length or a random draw and choose a room. | Phase 2 candidate |
| `/tools` and `/tools/*` | Discover and use the calculator, planner, and focus challenge generator. | Phase 2 candidates |
| `/blog` and `/blog/*` | Read guides with worked examples and contextual tool links. | Phase 2 candidates |
| `/chrome-extension` | Install and understand a released browser extension, including permissions and privacy. | Deferred |

The Phase 2 build includes only finished pages and working tools in the sitemap. The guides link to relevant timers and tools. [Content inventory](CONTENT_INVENTORY.md)

## Measurement

1. After deployment, verify Search Console and Bing Webmaster Tools, submit the canonical sitemap, and inspect the homepage and utilities. Track discovery and coverage separately from conversions.
2. Establish a baseline for non-brand impressions, clicks, click-through rate, query cluster, landing page, and device. Use available reports and label suppressed or missing data honestly.
3. Watch existing opted-in `landing_viewed`, `first_mission_started`, and `focus_session_started` events for engagement. Counts are directional. Separate page IDs, consent coverage, and missing search attribution prevent treating these as an all-visitor conversion rate. Keep questionnaire answers and task details out of reporting. [Analytics](../ANALYTICS.md)
4. Evaluate dedicated pages when actual queries and visitor behavior point to distinct intent. Compare live site changes across comparable periods and avoid attributing increases solely to SEO.

Use the technical foundation to verify the published set before commissioning more content. [Technical SEO](TECHNICAL_SEO.md)
