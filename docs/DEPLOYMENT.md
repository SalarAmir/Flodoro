# Flodoro deployment

Flodoro is a static React, TypeScript, and Vite app. Netlify serves `dist/` built from `SalarAmir/Flodoro` on `main`. The canonical production origin is [flodoro.app](https://flodoro.app). Check the [release report](RELEASE_REPORT.md) for the actual deployment and verification state.

## Build and release

Use Node.js 24 LTS. `.nvmrc` is shared by local development, GitHub Actions, and Netlify. Run `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`. For a local canonical-metadata smoke test, supply `VITE_PUBLIC_URL=https://flodoro.app` at build time and serve `dist/` with `npm run preview`. [Node.js release lines](https://nodejs.org/en/about/previous-releases) · [Netlify Node dependency management](https://docs.netlify.com/build/configure-builds/manage-dependencies/)

The project root is the site base. `netlify.toml` sets the build command to `npm run build`, the publish directory to `dist`, and the production metadata origin. The app changes views at `/`, so unknown paths can return 404. `robots.txt`, the one-page sitemap, and all illustrations use static paths. Vite's fingerprinted `/assets/` receive immutable caching. HTML and public illustrations use Netlify's default revalidation.

The policy limits scripts, fonts, and images to the site. Inline styles support Motion and the environment palette. HTTPS connections support the configured PostHog origin. Feedback and research use user-initiated external links and do not require iframes. The policy denies framing and blocks access to camera, microphone, geolocation, and payment APIs. Synthesized sound uses the browser audio engine and no microphone. [Netlify custom headers](https://docs.netlify.com/manage/routing/headers/)

## Public build variables

All `VITE_` values are public. Use Netlify **Project configuration → Environment variables** with build scope and the intended deploy context for optional values. Deploy again after changes. Keep private management tokens and registrar credentials out of Vite variables, source, and build output. [Netlify environment variables](https://docs.netlify.com/build/environment-variables/overview/)

| Variable | Purpose | Required | Where to obtain it | Netlify configuration |
| --- | --- | --- | --- | --- |
| `VITE_PUBLIC_URL` | Canonical origin and absolute social-image metadata | Production metadata | `https://flodoro.app` | Production value already in `netlify.toml`. Local or preview builds may omit it. |
| `VITE_POSTHOG_KEY` | Project token for optional event ingestion | Optional, paired with host | Dedicated PostHog project's public `phc_` token | Production build variable |
| `VITE_POSTHOG_HOST` | HTTPS event-ingestion origin | Optional, paired with key | PostHog project's region or self-hosted ingestion origin | Production build variable |
| `VITE_FEEDBACK_URL` | Published feedback form | Optional | Form provider's public HTTPS share URL | Production build variable |
| `VITE_QUESTIONNAIRE_URL` | Published nine-question research form | Optional | Published Tally or equivalent HTTPS share URL | Production build variable |

Missing analytics settings leave analytics off. Confirm project IP handling, disable GeoIP enrichment, and test opt-in and withdrawal against the live provider before enabling it. Missing form URLs hide their links. Publish the questionnaire with the exact approved questions, no identifiers, and provider-owned confirmation. [Analytics](ANALYTICS.md) · [Questionnaire setup](EXPERIENCE_ENHANCEMENTS.md#questionnaire)

## Netlify Git connection

The [Flodoro project](https://app.netlify.com/projects/flodoro) runs on the `salaramir` Free team. It tracks `SalarAmir/Flodoro` on `main` and uses the repository root, `npm run build`, and `dist`. If the connection ever needs repair, use **Project configuration → Build & deploy → Continuous deployment** on that project. Confirm the Git commit and inspect the build log under **Deploys**. The verified Netlify hostname is [flodoro.netlify.app](https://flodoro.netlify.app). [Netlify Git connection](https://docs.netlify.com/manage/projects/connect-project-to-repo/)

## Name.com DNS and HTTPS

1. Netlify lists `flodoro.app` as the primary domain and `www.flodoro.app` as its alias. These are the standard Netlify edge records for the Free project and its verified hostname. Netlify shows DNS and certificate status under [Domain management](https://app.netlify.com/projects/flodoro/domain-management). [Netlify external DNS](https://docs.netlify.com/manage/domains/configure-domains/configure-external-dns/)
2. Sign in to Name.com and open **My Domains → flodoro.app → Manage DNS Records**. Record the existing values, then replace the conflicting apex and `www` parking A records pointing to `91.195.240.94` with the two records below. Remove any parking forwarding rule for those hosts if enabled. Keep MX, SPF, DKIM, DMARC, ownership TXT records, and other subdomains. [Name.com ANAME records](https://www.name.com/support/articles/115010493967-adding-an-aname-alias-record)
3. Keep Name.com authoritative for this release. Netlify DNS could simplify an apex primary and edge routing, but delegation would first require copying and validating the complete DNS zone and explicit approval to change nameservers.
4. Reopen Netlify **Domain management → HTTPS** and verify DNS and certificate provisioning for both hosts. Check `https://flodoro.app` serves the expected build and that `https://www.flodoro.app` redirects to it. Check HTTP redirects to HTTPS, the certificate covers both hosts, and the canonical tag and sharing image use the apex. `.app` browsers require HTTPS via HSTS. [Netlify HTTPS](https://docs.netlify.com/manage/domains/secure-domains-with-https/https-ssl/)

| Type | Name.com host | Value | TTL |
| --- | --- | --- | --- |
| `ANAME` | Leave blank for `flodoro.app` | `apex-loadbalancer.netlify.com` | 300 seconds |
| `CNAME` | `www` | `flodoro.netlify.app` | 300 seconds |

Netlify's standard-edge fallback is an apex `A` record to `75.2.60.5` if ANAME is unavailable. Use one apex record type. The [release report](RELEASE_REPORT.md#domain) records the observed DNS state. If the certificate stays pending, check authoritative DNS, stale A/AAAA or CNAME records, and any existing CAA restriction against Netlify's certificate instructions. Recheck both HTTPS endpoints after propagation. [Netlify HTTPS troubleshooting](https://docs.netlify.com/manage/domains/secure-domains-with-https/troubleshooting-ssl-and-https/)

## Continuous delivery and recovery

Develop locally and run the quality gates. Open a PR to `main`, review GitHub Actions and the Netlify Deploy Preview when enabled, then merge. Netlify's Git integration builds `main` after pushes. The GitHub workflow reports checks independently. Require the `verify` job on `main` through GitHub branch protection if the project needs a merge gate. Inspect the deployed commit and any logs in Netlify **Deploys**. [Netlify Git workflows](https://docs.netlify.com/build/git-workflows/overview/)

If a published release regresses, revert the offending Git commit and let Netlify build it. For an urgent rollback, the site owner can temporarily publish a prior verified deployment from its detail page, then align `main` with a revert. A failed build leaves the last successful deployment in place. A later Git deploy can replace a manually restored release. Redeploy after editing optional environment values. [Netlify deploy management](https://docs.netlify.com/deploy/manage-deploys/manage-deploys-overview/)

Deploy rollback does not roll back browser storage. Progress, preferences, and consent are origin-specific. The localhost and Netlify-hostname test profiles do not transfer to `flodoro.app`. Keep schema changes backward compatible where possible. [Persistence](PERSISTENCE.md)

## Asset attribution

- Artwork is under `public/flodoro/`. The three current environments and Lakeside Retreat are original project SVGs. The earlier greenhouse, study, and harbor artwork was generated for Flodoro. The greenhouse JPEG is the current social image. [Design system and provenance](DESIGN_SYSTEM.md)
- The four soundscapes are synthesized from project code with the Web Audio API. They use no downloaded or sampled recordings. [Sound design](EXPERIENCE_ENHANCEMENTS.md#ambient-sound-and-asset-provenance)
- Figtree uses the SIL Open Font License 1.1. Lucide includes ISC and MIT notices. React, React DOM, Base UI, Motion, and shadcn use their upstream terms. Bundled notices are under [`public/licenses/`](../public/licenses/). The project has no new blanket redistribution license.
