# Flodoro MVP v0.1.0 release report

Release verification took place on 30 November 2026. Netlify Free published the verified release from `main`. The public MVP is live at [flodoro.app](https://flodoro.app).

## Release scope

The release includes randomized whole-minute work sessions, pause modes, local session recovery, missions and three illustrated environments, XP, keepsakes, ordinary breaks, Special Rest, and synthesized ambient sound. Analytics, feedback, and the external research questionnaire are optional build integrations. The form's nine approved questions are maintained in the [experience enhancements guide](EXPERIENCE_ENHANCEMENTS.md#questionnaire).

## Verification and security

- A clean `npm ci` on Node 24.22.3, ESLint, TypeScript, all 89 Vitest tests across six files, and the production build completed successfully. The reviewed dependency audit reported zero vulnerabilities.
- Playwright 1.65.1 with Chrome 158 checked the compiled production app at 1440, 1024, 768, 390, and 320 CSS pixels. The run covered mission reveal, pause and reload, all three themes, an unpausable custom run, recovery, XP and Rest Progress, a 20-minute retreat redemption, a 25-minute ordinary break, keyboard access to privacy, and native audio start and mute. No page errors or third-party requests were recorded in the default build.
- The same five widths passed on the published Netlify hostname using isolated browser profiles. Playwright MCP separately checked the desktop reveal, start, pause, resume, early end, and return to the lobby, and checked the reveal on mobile. The CDN served the entry script, CSS, illustrations, robots, sitemap, favicon, and social image. The application logged no errors. Chromium recorded a CSP message for Netlify's injected Free-plan badge. The site keeps its strict script policy. [Netlify badge and CSP behavior](https://docs.netlify.com/manage/projects/powered-by-netlify-badge/)
- After HTTPS activation, the isolated production smoke passed at all five widths on `https://flodoro.app`. Playwright MCP also followed the `www` redirect, verified the canonical tag and no mixed-content requests, and completed a reveal, start, pause, reload, resume, and early exit at 390 CSS pixels.
- A local compiled build with intercepted provider requests verified that analytics was silent before consent and after withdrawal, emitted one app open and one tracked reroll, and opened configured feedback and questionnaire links without referrers. Vitest covers duplicate awards and the opt-in Special Rest unlock and redemption signals. No real PostHog ingestion or form submission was tested.
- The main JavaScript entry is 349.57 kB (115.08 kB gzip). The primitives chunk adds 58.62 kB gzip. Collection and preferences use separate lazy chunks. The CSS is 14.33 kB gzip. The settings and research entry remain accessible from one root route.
- The public GitHub destination was verified empty before publication. The local history is preserved and `main` is the intended branch.
- The existing history and release file set were checked for private credentials and unsafe files. Fixture values in tests are synthetic. Local environment, IDE, agent, and hosting state stay outside the release file set.
- The release lockfile includes the compatible shadcn update addressing the transitive minimatch advisory. [GitHub security advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249)
- Netlify production builds set the canonical origin. Hosting rules contain a CSP and other security headers. The app uses one route, a root sitemap, and a static production favicon and social image.

## Publication status

- Pushed release commit [`4e89f451bd39642f66c771d0f761018b27de36db`](https://github.com/SalarAmir/Flodoro/commit/4e89f451bd39642f66c771d0f761018b27de36db) to `main` with the previous local history intact. [GitHub Actions passed for that SHA](https://github.com/SalarAmir/Flodoro/actions/runs/46398247845).
- Netlify deployed that same SHA as a Git-backed `main` production build and reported it ready. It uses the root directory, `npm run build`, `dist`, and the public canonical URL `https://flodoro.app`. [Netlify deployment](https://app.netlify.com/projects/flodoro/deploys/6b0d4df0721b05147271ac27) · [Verified hosted app](https://flodoro.netlify.app)
- PostHog, the feedback form, and the nine-question hosted questionnaire were left unconfigured. The opt-in and form links appear when their corresponding public values are supplied. Use the [environment variable setup](DEPLOYMENT.md#public-build-variables) and verify the live providers before enabling them.

## Domain

Netlify has `flodoro.app` as its primary domain and `www.flodoro.app` as the alias. The domain owner updated Name.com and all four authoritative nameservers now return `75.2.60.5` for the apex and `flodoro.netlify.app` as the `www` CNAME. Google and Cloudflare public DNS agree. After the DNS update, Netlify activated a trusted Let's Encrypt certificate covering both names. HTTPS returns `200` for the apex and `301` from `www` to the apex. Both HTTP hostnames redirect to HTTPS. [Netlify domain management](https://app.netlify.com/projects/flodoro/domain-management) · [Name.com cutover checklist](DEPLOYMENT.md#namecom-dns-and-https)

## Launch recommendation

Go for the public MVP on `https://flodoro.app`. Progress created on the Netlify hostname stays on that hostname. Browser coverage in this report is Chromium, including mobile viewport emulation.
