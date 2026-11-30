# Flodoro MVP v0.1.0 release report

Release preparation began on 30 November 2026. The target is `main` in [SalarAmir/Flodoro](https://github.com/SalarAmir/Flodoro), with Netlify hosting [flodoro.app](https://flodoro.app).

## Release scope

The release includes randomized whole-minute work sessions, pause modes, local session recovery, missions and three illustrated environments, XP, keepsakes, ordinary breaks, Special Rest, and synthesized ambient sound. Analytics, feedback, and the external research questionnaire are optional build integrations. The form's nine approved questions are maintained in the [experience enhancements guide](EXPERIENCE_ENHANCEMENTS.md#questionnaire).

## Verification and security

- A clean `npm ci` on Node 24.22.3, ESLint, TypeScript, all 89 Vitest tests across six files, and the production build completed successfully. The reviewed dependency audit reported zero vulnerabilities.
- Playwright 1.65.1 with Chrome 158 checked the compiled production app at 1440, 1024, 768, 390, and 320 CSS pixels. The run covered mission reveal, pause and reload, all three themes, an unpausable custom run, recovery, XP and Rest Progress, a 20-minute retreat redemption, a 25-minute ordinary break, keyboard access to privacy, and native audio start and mute. No page errors or third-party requests were recorded in the default build.
- The main JavaScript entry is 349.57 kB (115.08 kB gzip). The primitives chunk adds 58.62 kB gzip. Collection and preferences use separate lazy chunks. The CSS is 14.33 kB gzip. The settings and research entry remain accessible from one root route.
- The public GitHub destination was verified empty before publication. The local history is preserved and `main` is the intended branch.
- The existing history and release file set were checked for private credentials and unsafe files. Fixture values in tests are synthetic. Local environment, IDE, agent, and hosting state stay outside the release file set.
- The release lockfile includes the compatible shadcn update addressing the transitive minimatch advisory. [GitHub security advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249)
- Netlify production builds set the canonical origin. Hosting rules contain a CSP and other security headers. The app uses one route, a root sitemap, and a static production favicon and social image.

## Domain

Before cutover, public DNS returned `91.195.240.94` for both the apex and `www`. Authority was served by four `name.com` nameservers. TLS handshakes from the release environment failed for both hostnames, so a valid Flodoro HTTPS release and redirect were not verified at those endpoints. Project-specific DNS values and their verification are recorded here after Netlify provisioning. Follow the [Name.com cutover checklist](DEPLOYMENT.md#namecom-dns-and-https).

## Publication status

The deployment and browser verification results are appended here as the release progresses. The optional PostHog and form values need live provider configuration before their respective features are offered. The timer remains usable with those settings absent.
