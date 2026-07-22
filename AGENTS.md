# Cotizador Online: Agent Guide

## Purpose and reading order

Cotizador Online is a Spanish-language internal application for managing a product catalogue, creating quotations, tracking production, and exporting quotation PDFs. It uses Next.js 16, React 19, TypeScript, Tailwind CSS 4, HeroUI, MongoDB/Mongoose, Zod, and Vitest.

Instructions are hierarchical: read this file first, then the closest nested `AGENTS.md` for the files you will change. Do targeted inspection instead of scanning the entire repository.

## Commands and environment

| Need | Command / source of truth |
| --- | --- |
| Install | `pnpm install` (pnpm 10.34.5) |
| Develop | `pnpm dev` |
| Test | `pnpm test` |
| Coverage | `pnpm test:coverage` |
| Production build | `pnpm build` |
| React health diagnostic | `pnpm run doctor` (informational; not a CI gate) |
| Seed a user | `pnpm seed` |
| Environment template | `.env.example` |

Required configuration is `MONGO_DB_URI`, `AUTH_SECRET`, `NEXT_PUBLIC_BASE_URL`, and `BASE_URL`. `APP_URL` and `VERCEL_URL` can additionally affect origin validation. Never commit a populated `.env` or log credentials, tokens, or connection URIs.

Known verification baseline: `pnpm test` passes. `pnpm exec tsc --noEmit` currently fails with TS2532 in `src/tests/security.test.ts`; do not attribute that failure to an unrelated change. `pnpm lint` runs ESLint through the flat configuration in `eslint.config.mjs`.

pnpm delays newly released packages for seven days and rejects dependency provenance downgrades. Trust downgrades are checked for packages released within 30 days, allowing older ecosystem packages that predate provenance support. Update security fixes before relying on that delay; do not bypass it without recording why. Tooling added under this policy must use a mature exact release until a newer release reaches the threshold.

## Map and working rules

| Area | Start here |
| --- | --- |
| Routes, route handlers, authentication | `src/app/` and `src/app/AGENTS.md` |
| React UI and quotation interactions | `src/components/` and `src/components/AGENTS.md` |
| Domain, persistence, data access, shared utilities | `src/` and `src/AGENTS.md` |
| Seed data | `scripts/seed.js` |
| Tests | `src/tests/` |

The normal data path is: page or client component -> repository in `src/data` -> `FetchService` -> route handler -> Mongoose model -> MongoDB. Server-rendered admin pages may call a repository with the custom session cookie to preload data.

- Use `@/` for imports from `src`; TypeScript is strict and has `noEmit` enabled.
- Preserve the existing Spanish product copy and visible status names unless the product request changes them.
- Keep runtime behavior, API payloads, schemas, and UI calculations aligned when changing a domain rule. Add or update focused Vitest coverage for route/security behavior.
- Use `apply_patch` for edits and leave unrelated working-tree changes untouched.
- Update the nearest `AGENTS.md` when changing a documented command, contract, invariant, or architectural boundary.

## Caution: unconfirmed / legacy code

`src/data/categories.repository.ts` and the Category UI reference `/admin/categories/api`, but no matching route or category model is present. Treat that path as legacy: trace actual consumers before extending, reviving, or deleting it.

`src/auth.ts` and `src/auth.config.ts` contain NextAuth configuration, while the active application flow uses the custom signed `session` cookie from `src/lib/session.ts`, checked by `src/proxy.ts` and `src/lib/dal.ts`. Do not consolidate or remove either authentication path without an explicit migration.

## Optional local skills

When the agent runtime supports project skills, use the relevant guide under `.agents/skills/`: `next-best-practices` for App Router work, `frontend-design` or `tailwind-css-patterns` for UI, and `accessibility` for accessibility reviews. They are optional aids, not prerequisites for making a change.
