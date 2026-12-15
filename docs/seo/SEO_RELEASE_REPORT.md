# Flodoro SEO Phase 3 release · December 15, 2026

## Implementation

The static build covers 14 indexable routes. The homepage, random Pomodoro, flexible focus, gamified focus and study pages are joined by the tools directory, Pomodoro calculator, study scheduler, focus challenge, blog index, and four guides. The generated documents carry initial metadata, canonical URLs, Open Graph data, and appropriate JSON-LD. The standalone timers reuse the deadline engine and keep their state apart from app progression. The sitemap omits app, onboarding, and deferred routes. [Route inventory](CONTENT_INVENTORY.md)

## Verification

- Vitest passed **131 tests in 14 files**. ESLint, TypeScript, the Vite production build and the GitHub HTML audit passed.
- The raw HTTP audit verified all **14 indexable documents**, 30 internal link targets and six images locally and on the live domain. Checks covered unique titles and descriptions, one H1, canonical URLs, Open Graph metadata, JSON-LD, article dates, robots.txt, sitemap inclusion, asset MIME types, HTTPS redirects, security headers, and genuine 404 responses. `/app` and `/onboarding` return 200 with noindex.
- Playwright ran **80 viewport checks across 16 routes** at 1440, 1024, 768, 390, and 320 px on the production build. Keyboard testing reached the skip link and reduced-motion mode was exercised. The random timer, fixed study timer, calculator, schedule generator, copy/print, challenge reroll, and optional sound controls worked.
- Product regression checks completed the questionnaire and skipped its reveal animation, exercised Skip for now, checked the unpausable mode and recovered its original 37-minute session and environment. A separate 100-minute focus session earned 110 XP, two keepsakes, 100 Rest Credits, and a Special Retreat in the test profile. The retreat used its token without spending Rest Credits. A 5-minute earned break spent 15 credits, and app ambient audio worked. The standalone timer and reward demo preserved a paused app snapshot unchanged.
- Post-deploy Playwright ran 32 viewport checks across the same routes at 390 and 1440 px. The production timer, app recovery, questionnaire, earned rewards, retreat, calculator, schedule, clipboard, print, mission reroll, and audio toggle passed. The Netlify badge warning documented below was the only console issue observed.

### Lighthouse mobile lab, local production build

| Page | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Homepage | 95 | 100 | 100 | 100 | 2.12 s | 0.00010 | 155 ms |
| Random Pomodoro timer | 93 | 100 | 100 | 100 | 2.06 s | 0.00031 | 246 ms |
| Study schedule generator | 94 | 100 | 100 | 100 | 2.03 s | 0.00020 | 213 ms |
| Study schedule guide | 97 | 100 | 100 | 100 | 2.05 s | 0.00020 | 108 ms |

Each row is one Lighthouse 12.8.2 run using the default mobile lab profile. The live random timer scored **92 performance, 100 accessibility, 93 best practices, and 100 SEO**, with **2.23 s LCP, 0 CLS, and 141 ms TBT**. The production badge warning appears in the live console audit. TBT describes main-thread blocking in each run. Field INP remains unmeasured.

## Deployment

GitHub accepted the fast-forward push to `SalarAmir/Flodoro` on `main`. **Verify Flodoro** completed successfully. Netlify reports production deploy `6b21a0cbfc6515581f0c2491` ready for the exact release commit `d55f5963c2e88c856087fb1a1ece1df3949e38db`. It published at 22:19 Bucharest time. [Production](https://flodoro.app) · [Release commit](https://github.com/SalarAmir/Flodoro/commit/d55f5963c2e88c856087fb1a1ece1df3949e38db) · [GitHub checks](https://github.com/SalarAmir/Flodoro/commit/d55f5963c2e88c856087fb1a1ece1df3949e38db/checks) · [Netlify deploy](https://app.netlify.com/projects/flodoro/deploys/6b21a0cbfc6515581f0c2491)

The Free-plan Netlify badge injects a helper that attempts inline execution inside its `about:srcdoc` frame. The production CSP blocks that helper. Playwright reproduced the warning and isolated it to the injected Netlify script. The application’s security policy stays enforced. [Netlify badge settings](https://docs.netlify.com/manage/projects/powered-by-netlify-badge/)

## Indexing

- **Sitemap verified live.** Every entry is a canonical, readable HTTP 200 page intended for indexing. [Sitemap](https://flodoro.app/sitemap.xml) · [robots.txt](https://flodoro.app/robots.txt)
- **IndexNow submitted.** The live key and all 14 changed canonical URLs passed preflight. The endpoint returned **HTTP 202**, which records receipt pending key validation. A new Netlify environment-variable write returned HTTP 403, so the build uses a generated public verification value and publishes its text file directly. This public value cannot authenticate to Netlify. [IndexNow protocol](https://www.indexnow.org/documentation)
- **Search Console and Bing pending.** No authorized property access was available. The public DNS lookup did not expose a Google verification TXT record, which does not establish a property’s verification status. Index coverage, traffic, and ranking data remain unverified. [Owner verification and sitemap steps](SEO_OPERATIONS.md#account-and-analytics-setup)

## Analytics

The release adds opt-in activity events across landing pages, tools, articles, and app CTAs. PostHog IDs remain document-scoped and the app can accept a fixed source identifier for grouped attribution. The expanded disclosure requires a fresh grant. An intercepted browser fixture verified consent gating, view deduplication, withdrawal, allowed attribution, article/onboarding events, and unique completion events. Playwright verified that live analytics is off and the timer still works. Production PostHog credentials and dashboard access are unavailable. [Event contract](../ANALYTICS.md#public-tools-and-acquisition) · [Funnel definitions](SEO_OPERATIONS.md#what-to-measure)

## Priorities after launch

Start with random Pomodoro and study timer queries. Compare actual search intent with tool engagement and accepted first sessions. Prioritize improvements to those pages before expanding the catalog. Keep the extension page deferred until a verified installable release exists. [Operating backlog](SEO_OPERATIONS.md#prioritized-backlog)
