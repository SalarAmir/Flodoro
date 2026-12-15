# Flodoro SEO Phase 3 release

## Implementation

The static build covers 14 indexable routes. The homepage, random Pomodoro, flexible focus, gamified focus and study pages are joined by the tools directory, Pomodoro calculator, study scheduler, focus challenge, blog index, and four guides. The generated documents carry initial metadata, canonical URLs, Open Graph data, and appropriate JSON-LD. The standalone timers reuse the deadline engine and keep their state apart from app progression. The sitemap omits app, onboarding, and deferred routes. [Route inventory](CONTENT_INVENTORY.md)

## Verification

The release log records the automated check results, browser matrix, raw HTML inspection, and representative Lighthouse lab runs. Lighthouse responsiveness uses Total Blocking Time. Real-user INP and indexing are separate measurements.

## Deployment

The authorized destination is `SalarAmir/Flodoro` on `main`, deployed through the existing Netlify project to [flodoro.app](https://flodoro.app). The release commit and publish result will be recorded after the production deployment is verified.

## Indexing

The build produces a canonical sitemap, robots.txt, and the public IndexNow key file. IndexNow submissions run after production verification for changed public URLs. Google Search Console and Bing Webmaster Tools require access to their verified properties. [Search setup and operating guide](SEO_OPERATIONS.md#account-and-analytics-setup)

## Analytics

The release adds opt-in activity events across landing pages, tools, articles, and app CTAs. PostHog identifiers remain document-scoped and the app can accept a fixed source identifier for grouped attribution. The expanded disclosure requires a fresh grant. Real user and revenue counts are outside this release report. [Event contract](../ANALYTICS.md#public-tools-and-acquisition) · [Funnel definitions](SEO_OPERATIONS.md#what-to-measure)

## Priorities after launch

Start with random Pomodoro and study timer queries. Compare actual search intent with tool engagement and accepted first sessions. Prioritize improvements to those pages before expanding the catalog. Keep the extension page deferred until a verified installable release exists. [Operating backlog](SEO_OPERATIONS.md#prioritized-backlog)
