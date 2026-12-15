# Flodoro SEO operations

The acquisition path starts with a search impression, then a click, a public page, a tool action, a standalone focus start, the full-app CTA, and an accepted app session. Visitors may enter the app directly. Future extension installs and premium conversions belong in the funnel once those products exist.

## What to measure

| Metric | Definition | Source |
| --- | --- | --- |
| Impressions, clicks, CTR | Use each engine’s reported impressions and clicks. CTR is clicks divided by impressions within the same filter. Separate branded and non-branded queries and show the reporting period. | Google Search Console and Bing Webmaster Tools |
| Average search position | Use the engine’s reported average. Interpret it by query, page, device, and geography where the underlying report exposes them. | Google Search Console and Bing when available |
| Indexed pages | Compare the intended canonical URL list in the sitemap with the engine’s reported indexed pages. Inspect exclusions at their URLs. Sitemap membership alone does not establish indexing. | Google Search Console Pages and URL Inspection, Bing indexing and URL Inspection |
| Tool engagement | Unique consenting documents with `free_tool_interaction` after `free_tool_opened`, divided by unique consenting documents with `free_tool_opened`. Break down by `tool_id`. | PostHog ordered funnel |
| Standalone focus starts | Unique consenting tool documents with `standalone_timer_started` divided by corresponding `free_tool_opened` documents. Filter to countdown tools. | PostHog ordered funnel |
| Standalone completion | Same-document `standalone_timer_started` → `standalone_timer_completed`. Compare event counts as volumes separately. Timer expiry reconciled on reload is outside this same-document funnel. | PostHog |
| Full-app CTA rate | Unique consenting public documents with `full_flodoro_cta_clicked` divided by consenting views of the matching page event. Use separate filters for landing pages, tools, and articles to avoid overlapping denominators. | PostHog ordered funnel |
| Full-app activation | Among app documents with an allowlisted `source_page_slug`, measure `app_opened` → `focus_session_started` and show `first_main_app_session_started` separately. The source slug permits grouped attribution across navigation. Public and app documents have separate anonymous IDs. | PostHog |
| Main-app completion | Analyze `focus_session_started` → `focus_session_completed` in the same consenting document. Show recovered completions and early ends as separate volume measures when interpreting the funnel. | PostHog |
| Returning users | Unavailable with the current document-scoped IDs. Report weekly open counts as activity volume. A returning-user metric would require a separately agreed definition and instrumentation. | Current PostHog activity data only |
| Extension installs and premium | Future listing visits, installs, activations and paid conversion, when a verified listing and billing exist. | Future Chrome Web Store reporting and future billing data |

A `search_referral` is a coarse incoming category based on a recognized search host. It cannot separate paid and organic traffic or recover a suppressed referrer. Use the search engines’ reports for organic search. The event joins only work for consenting documents. Report counts alongside rates and label missing or suppressed data.

## Account and analytics setup

1. In [Google Search Console](https://search.google.com/search-console), add a **Domain** property for `flodoro.app`. Use the owner’s provided TXT verification value. In Name.com go to the domain’s **Manage DNS Records**, add the TXT at the apex using the blank host field, save, then verify in Search Console. Keep the TXT in place. In **Sitemaps**, submit `https://flodoro.app/sitemap.xml`. Use **URL Inspection** on the homepage, random timer, tools directory, and a guide. Use the normal **Request indexing** action on priority URLs as appropriate. The specialized Google Indexing API is limited to eligible job postings and qualifying livestream pages. [Ownership verification](https://support.google.com/webmasters/answer/9008080) · [Sitemaps](https://support.google.com/webmasters/answer/7451001) · [URL Inspection](https://support.google.com/webmasters/answer/9012289) · [Indexing API](https://developers.google.com/search/apis/indexing-api/v3/quickstart)
2. In [Bing Webmaster Tools](https://www.bing.com/webmasters/), import the verified Google Search Console property or add `https://flodoro.app` and verify by one of the methods Bing offers. Confirm the sitemap imported or submit `https://flodoro.app/sitemap.xml` in **Sitemaps**. Open **URL Inspection** on the same priority set, and check crawl and indexing reports. [Add and verify a Bing site](https://www2.bing.com/webmasters/help/add-and-verify-site-12184f8b)
3. If an existing PostHog project is available, set its public `VITE_POSTHOG_KEY` and HTTPS ingestion `VITE_POSTHOG_HOST` in the Netlify production build environment. Verify the configured project discards IP data, with replay, autocapture, and GeoIP enrichment disabled. Redeploy when approved. Validate a fresh decline, new grant, tool event, and withdrawal in **Activity** without exposing real task text. [Event contract](../ANALYTICS.md)
4. In PostHog, create a dashboard named **Flodoro acquisition**. Add Trends for landing, tool and article views with a `page_slug` breakdown. Add ordered Funnels for tool engagement, standalone start and completion, public CTA clicks, attributed app starts, and main-app completions using the table above. Select unique IDs for funnels, a 30-minute same-document window, and a `tool_id` or `source_page_slug` breakdown where appropriate. Add event-count trends for `study_schedule_generated`, `schedule_copied`, `onboarding_started`, `onboarding_skipped`, and `first_main_app_session_started`. Save those insights to the dashboard. [PostHog Funnels](https://posthog.com/docs/product-analytics/funnels) · [PostHog Trends](https://posthog.com/docs/product-analytics/trends/overview)

## Weekly checklist

- Review Search Console impressions, organic clicks, top queries, CTR and indexing issues.
- Compare Bing coverage and crawl issues against the same priority URLs.
- Review tool engagement, standalone and first-app-session conversions, event counts, and consent coverage. Note that retention is unavailable with document-scoped IDs.
- Compare query intent to the page’s actual first action. Record content or UX changes worth testing.

## Monthly checklist

- Review underperforming pages by query, page and device, with enough impressions to interpret CTR.
- Find new relevant queries and improve useful existing content, examples, and internal links.
- Retest mobile performance and behavior on the largest entry pages and busy tools.
- Review competitor changes and prioritize a new tool only when a distinct job has evidence of demand.

## Shipping an update

1. Register the route and useful content in `src/public/catalog.ts`. Attach an existing interactive component or build the smallest tool for the identified task. Add instructional examples, a related route, and a direct app action. Keep local tool state isolated.
2. Use a unique title, description, H1, and canonical. For a guide, record the actual publication date and change the modified date only for substantial updates. Check meaningful breadcrumbs and JSON-LD. Use the sitemap generator’s indexable catalog and leave private and unfinished pages outside it.
3. Run lint, type checking, tests, and `npm run build`. Serve the local build and run `npm run audit:seo -- http://127.0.0.1:4173`. Inspect the initial HTML, keyboard interactions, mobile layout, and tool arithmetic. Compare the public entry and previous sitemap when retiring a URL.
4. Push approved work to `main`, then confirm GitHub CI and the published Netlify deploy SHA. Run `npm run audit:seo` against production. Confirm HTTPS, aliases, security headers, canonical paths, contact points, and direct access.
5. After the corresponding change is live, run `npm run indexnow -- https://flodoro.app/path` for exactly the new or updated canonicals. For a real removal, run `npm run indexnow -- --removed previous-sitemap.xml https://flodoro.app/retired-path`. The latter requires a previous sitemap and a live 404 or 410. The default public verification key ships as a root text file. An optional `FLODORO_INDEXNOW_KEY` override must match between builds and submission. A 200 or 202 records receipt, with 202 awaiting key validation. Keep the list and response in the release log. [IndexNow protocol](https://www.indexnow.org/documentation)

## Prioritized backlog

1. Verify and measure the random timer and study clusters using actual query impressions, CTR, and tool actions.
2. Improve the strongest pages based on observed questions and where visitors stop. Reuse the existing variable interval, flexible focus, and study guides.
3. Consider a multi-day exam planner when users need a workflow beyond the single-window schedule generator.
4. Publish the Chrome extension page only with a real listing, permissions disclosure, supported behavior and accurate availability.
