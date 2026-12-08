# Flodoro

Flodoro is a local-first focus timer. Reveal a mission, roll a work duration, and settle into an illustrated environment. Completed sessions earn XP, keepsakes, and Rest Progress for a Lakeside Retreat.

The official production URL is [flodoro.app](https://flodoro.app). See the [release report](docs/RELEASE_REPORT.md) for its current verification status.

- Work sessions draw uniformly from 25–55 whole minutes by default. Set a custom range, reroll before Start, or choose an unpausable session. Preference changes apply before Start.
- Explore Enchanted Forest, Moonlit Observatory, and Cloud Workshop with optional ambience and reduced-motion controls. Completed focus earns credits you can spend on 5–15-minute timers. You can step away anytime.
- Progress, settings, and session recovery live in the current browser profile and origin. Data on localhost or a Netlify hostname stays on that origin when you open the custom domain.

## Development

Flodoro uses React, TypeScript, Vite, Tailwind CSS, Base UI, Motion, and Vitest. Use Node.js 24 LTS as specified in `.nvmrc`.

```sh
npm ci
npm run dev
```

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run preview
```

Copy `.env.example` to `.env.local` for optional public configuration. Vite embeds `VITE_` values in the build. Netlify builds `main` with `npm run build` and publishes `dist`. [Environment variables and deployment](docs/DEPLOYMENT.md)

The original artwork and synthesized soundscapes are documented alongside attribution and licenses for the bundled font and libraries. [Asset attribution](docs/DEPLOYMENT.md#asset-attribution)

- [Product brief](docs/PRODUCT_BRIEF.md)
- [Public beta setup and verification](docs/PUBLIC_BETA.md)
- [Analytics contract and measurement](docs/ANALYTICS.md)
- [Local persistence and recovery](docs/PERSISTENCE.md)
