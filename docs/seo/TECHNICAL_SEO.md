# Technical SEO

## Audit and architecture

The pre-Phase-1 production build returned one Vite HTML document with an empty React mount. The browser filled the homepage content and changed route titles. App and onboarding shared the homepage response and lacked an initial noindex directive. The hand-maintained sitemap correctly listed the homepage alone. Netlify already had exact app/onboarding rewrites, HTTPS host management, immutable fingerprinted assets, and a restrictive content security policy.

The build keeps React, Vite, and Netlify. Vite produces the client bundles and HTML template first. Its second, build-only SSR pass compiles [the renderer](../../src/seo/render.tsx) under `node_modules/.cache/flodoro-seo`. The generator takes that template, inserts the rendered page and metadata, and outputs plain files in `dist/`. Netlify serves only `dist/`. No application server, runtime SSR, or new dependency is required.

The homepage uses the same React components before and after hydration. The renderer resolves lazy sections ahead of time and rejects script markup emitted inside the prerendered body. This keeps the document compatible with Netlify's existing `script-src 'self'` policy. It renders with a deterministic empty public snapshot and reads browser storage, accessibility preferences, and the timer state through client subscriptions. The app and questionnaire replace their static descriptions with the existing interactive client views. Returning users with a session still resume in the app. Audio has no autoplay and uses local synthesis on demand. Analytics consent and questionnaire handling retain the existing behavior. [Persistence](../PERSISTENCE.md) · [Analytics](../ANALYTICS.md)

## Pages, metadata, and indexing

| URL | Production file | HTTP behavior | Indexing |
| --- | --- | --- | --- |
| `/` | `index.html` | 200 with the complete homepage in the response | Indexable and in sitemap |
| `/app` | `app.html` | Exact Netlify rewrite serves 200, including on refresh | `noindex, follow` and outside sitemap |
| `/onboarding` | `onboarding.html` | Exact Netlify rewrite serves 200 | `noindex, follow` and outside sitemap |
| Unknown path | `404.html` | Netlify's custom 404 serves the page with HTTP 404 | `noindex, follow` and no canonical |

The [typed route catalog](../../src/lib/seo.ts) controls titles, descriptions, canonical paths, indexability, social cards, structured data, classification, and sitemap eligibility. The origin is always `https://flodoro.app` and the homepage canonical ends in `/`. Hash anchors and query parameters introduce no sitemap entries. Use a unique title and description, a natural H1, and visible content that supports every search claim.

[The post-build generator](../../scripts/build-seo.mjs) writes the sitemap from routes that are both indexable and explicitly eligible. Set `lastModified` only for a meaningful content update. Current sitemap entries omit it. robots.txt points to the canonical sitemap and permits crawlers to read the noindex directives. These rules control indexing, and visitors can still open both utility pages. [Google sitemap guidelines](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) · [Google noindex guidance](https://developers.google.com/search/docs/crawling-indexing/block-indexing)

The homepage JSON-LD graph identifies Flodoro as the publisher, website, and free web application. It contains no rating, review, address, or user-count claims. The graph describes the product without relying on review-rich results. FAQ stays as ordinary visible content. Use Article or BreadcrumbList when a published route has the corresponding content and hierarchy. [Schema.org WebApplication](https://schema.org/WebApplication) · [Google software app eligibility](https://developers.google.com/search/docs/appearance/structured-data/software-app)

Phase 2 uses a [typed content catalog](../../src/public/catalog.ts) for the new public pages. The same SEO build writes their flat HTML documents, including nested tools and guides, and adds them to the sitemap. They hydrate outside the app shell, and their tab-local timer store shares the app’s timer rules without connecting to its progression or analytics. The content inventory lists current routes and deferred candidates. Netlify retains the existing headers, asset rules, and custom domain configuration. Host behavior should be rechecked after the owner deploys. [Content inventory](CONTENT_INVENTORY.md) · [Netlify redirect options](https://docs.netlify.com/manage/routing/redirects/redirect-options/)

## Search engine setup

| Build variable | Purpose |
| --- | --- |
| `FLODORO_GOOGLE_SITE_VERIFICATION` | Optional exact Google HTML verification content value. Generates the homepage `google-site-verification` meta tag. |
| `FLODORO_BING_SITE_VERIFICATION` | Optional exact Bing HTML verification content value. Generates the homepage `msvalidate.01` meta tag. |
| `FLODORO_INDEXNOW_KEY` | Optional override for the default public verification key. The build writes `/<key>.txt` at the publication root. |

1. Prefer a Google Search Console **Domain** property for `flodoro.app`. Add Google's verification TXT in the domain's DNS and keep it there. For a URL-prefix property using HTML verification, set the supplied build value instead. [Search Console ownership verification](https://support.google.com/webmasters/answer/9008080)
2. Add the site in Bing Webmaster Tools. Use its offered DNS verification, import a verified Search Console property where appropriate, or set its supplied HTML value. Add optional values with Netlify production build scope and redeploy once the owner approves. Use the webmaster tools directly to confirm. [Bing Webmaster Tools](https://www.bing.com/webmasters/)
3. Submit `https://flodoro.app/sitemap.xml` in both consoles after publication. Inspect the homepage and ensure the noindex documents are crawlable. Verify the canonical HTTPS domain, `www` redirect, security headers, and a genuinely unknown URL on the deployed host.
4. For IndexNow, build locally and then use `npm run indexnow -- https://flodoro.app/` after the changed public pages and key file are live. Pass exactly the changed canonical URLs. If using a key override, use the same value locally and in the live build. The command checks the catalog, live verification file, and current indexing directives before posting. The removal command additionally requires a previous sitemap and a live terminal HTTP status. [SEO operations](SEO_OPERATIONS.md#shipping-an-update) · [IndexNow protocol](https://www.indexnow.org/documentation)

Verification codes and the IndexNow key file are public proof-of-ownership material. Use only owner-supplied values. Keep private account credentials outside the build and repository.

## Performance changes

The homepage's illustration is present in the initial HTML, has intrinsic dimensions, and loads eagerly with high fetch priority. The opening heading is visible without waiting on Motion. Illustrations farther down the page retain lazy loading. The visual environments use the existing compact SVGs and existing WebP variants remain available for photographic assets. The demo, world preview, pricing, and footer hydrate across separate boundaries. Pricing and footer dialogs load separately, and the initial public snapshot matches an empty browser store. Timer, settings, collection, and onboarding code remain split from the homepage. Audio is synthesized after interaction.

### Phase 1 mobile Lighthouse comparison

Lighthouse 12.8.2, headless Chromium, the default throttled mobile profile, and a median of three navigations per local production build. The baseline is the preserved build of commit `010b0d5`. Local request bytes and timing exclude Netlify edge compression and geography.

| Metric | Before | Phase 1 |
| --- | ---: | ---: |
| Performance | 94 | 96 |
| Accessibility | 100 | 100 |
| SEO | 100 | 100 |
| First Contentful Paint | 2.32 s | 2.05 s |
| Largest Contentful Paint | 2.46 s | 2.05 s |
| Cumulative Layout Shift | 0 | <0.001 |
| Total Blocking Time | 79 ms | 139 ms |
| Lighthouse script transfer | 166.7 kB | 170.1 kB |
| Requests | 14 | 17 |
| Raw homepage HTML | 1.8 kB | 29.7 kB |

The first prerendering pass had a 743 ms median Total Blocking Time. Smaller hydration boundaries, a stable fresh-store snapshot, and script-free static rendering brought that down to 139 ms. The final runs ranged from 107 to 398 ms. The homepage paints meaningful content earlier while client hydration adds some work after first paint. TBT is a lab proxy and INP needs interaction field data. Lighthouse SEO scores alone do not measure indexing or effectiveness. [Lighthouse performance scoring](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring)

### Phase 1 verification

- Vitest passed 123 tests. TypeScript, ESLint, and the production build passed.
- Playwright inspected the original production HTTPS host and confirmed homepage/app shell responses, the existing `www` redirect, and HTTP 404 for an unknown path. Local production HTML inspection verified distinct metadata, canonical URLs, one H1 per generated page, a parsed homepage JSON-LD graph, the sitemap and robots file, and the illustrated asset.
- Local Chromium smoke tests exercised 390 and 1440 CSS px, with no horizontal overflow or React errors. The homepage body and main links were present with scripts disabled. With scripts enabled, the sample reveal, environment selection, questionnaire, and timer worked. Navigating back through the homepage restored the paused session ID and duration. The test also confirmed that homepage navigation did not fetch the timer or onboarding bundle before needed. Applying the current production CSP to the new homepage caused no console errors during mission reveal and privacy-dialog checks. Vite preview returned 404 for an unknown URL and served the generated 404 document when requested directly. Netlify’s automatic use of that custom body still needs a hosted check once deployed.
- No Chrome DevTools MCP was available. Browser checks used Playwright MCP, and Lighthouse ran through its CLI. JSON-LD was parsed and checked locally against the intended Schema.org types and relationships. Search Console, Bing property verification, and a live IndexNow submission remain unverified.

### Files changed

| Area | Files |
| --- | --- |
| Document build and routing | `index.html`, `vite.config.ts`, `netlify.toml`, `package.json`, `scripts/build-seo.mjs`, `src/seo/render.tsx`, `src/lib/routes.ts`; removed `public/sitemap.xml` |
| Metadata and engine verification | `src/lib/seo.ts`, `src/lib/browser-seo.ts`, `src/lib/seo.test.ts`, `scripts/submit-indexnow.mjs`, `.env.example` |
| Hydration and landing | `src/main.tsx`, `src/Site.tsx`, `src/components/flodoro/{public-landing,primitives}.tsx`, `src/components/flodoro/ambient-playback.ts`, `src/lib/timer-store.ts` |
| Configuration cleanup | `src/lib/beta-config.ts`, `src/lib/analytics.test.ts` |
| Documentation | `docs/seo/{KEYWORD_RESEARCH,SEO_STRATEGY,TECHNICAL_SEO}.md`, `docs/{DEPLOYMENT,ONBOARDING,PUBLIC_BETA}.md` |

See [SEO strategy](SEO_STRATEGY.md) and [keyword research](KEYWORD_RESEARCH.md) for follow-up priorities.
