# Flodoro repository guide

## Scope and product references

This handoff covers product planning. Implement features when the user explicitly requests implementation.

- [Product brief](docs/PRODUCT_BRIEF.md) defines audience, goals, and visual direction.
- [MVP scope](docs/MVP_SCOPE.md) defines timer semantics, architecture, exclusions, and public beta acceptance.
- [User flows](docs/USER_FLOWS.md) defines screen behavior, interaction, and recovery.

## Working in this repository

- Inspect the working tree first and preserve existing edits. The current application starts in `src/main.tsx` and `src/App.tsx`. The shared theme lives in `src/index.css` and `src/components/theme-provider.tsx`.
- Keep React, TypeScript, Vite, Tailwind, and the local shadcn/ui Base UI Maia primitives. Use the existing `@/` alias. Use Motion for optional transitions, Lucide for product icons, and Vitest for rule and timer tests. Review the starter Hugeicons configuration before adding generated components.
- Keep rule evaluation in pure TypeScript and inject the clock and random source where needed. Derive running time from deadlines. Keep persisted state versioned and completion idempotent.
- Work durations always come from a randomized range and are shown before Start. The chosen duration and pause mode stay fixed during focus. Both modes allow early exit. Breaks and early exits leave earned progress intact.
- Keep the ready and result states playful and the active timer calm. Provide keyboard access, visible focus, accessible names, and static transitions under reduced motion. The experience needs no account or mandatory setup.
- Keep beta static and local-first. New infrastructure, SDKs, network collection, or product scope changes require explicit user direction.

## Verification when implementation is requested

- Run `npm run build` and `npm run lint`. The build runs `tsc -b` and checks the app and tooling TypeScript projects.
- Run `npx --no-install vitest run` when tests exist. The starter already declares Vitest and has no test script.
- Verify the affected flows in the browser, including desktop and mobile layout, keyboard interaction, reduced motion, and persistence where applicable. Use the beta checklist in the scope document before release.
