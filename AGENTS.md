# Cotizador Online: Agent Guide

## Purpose and reading order

Cotizador Online is a Spanish-language internal application for managing a product catalogue, creating quotations, tracking production, and exporting quotation PDFs. It uses Next.js 16, React 19, TypeScript, Tailwind CSS 4, HeroUI, MongoDB/Mongoose, Zod, and Vitest.

Instructions are hierarchical: read this file first, then the closest nested `AGENTS.md` for the files you will change (`src/AGENTS.md`, `src/app/AGENTS.md`, `src/components/AGENTS.md`). Do targeted inspection instead of scanning the entire repository.

## Commands and environment

| Need                    | Command / source of truth                                                          |
| ----------------------- | ---------------------------------------------------------------------------------- |
| Install                 | `pnpm install` (pnpm 10.34.5)                                                      |
| Develop                 | `pnpm dev`                                                                         |
| Test                    | `pnpm test`                                                                        |
| Coverage                | `pnpm test:coverage` (scoped to `lib/security.ts` and `admin/quoter/api/route.ts`) |
| Lint                    | `pnpm lint` (`eslint src`)                                                         |
| Production build        | `pnpm build`                                                                       |
| Format                  | `pnpm prettier` (rewrites `src/**`; run only on files you changed)                 |
| React health diagnostic | `pnpm run doctor` (pinned `react-doctor` 0.7.8; informational, not a CI gate)      |
| Seed a user             | `pnpm seed`                                                                        |
| Environment template    | `.env.example`                                                                     |

Required configuration is `MONGO_DB_URI`, `AUTH_SECRET`, `NEXT_PUBLIC_BASE_URL`, and `BASE_URL`. `APP_URL` and `VERCEL_URL` can additionally affect origin validation. Never commit a populated `.env` or log credentials, tokens, or connection URIs.

`scripts/seed.js` ignores `.env`: it connects to a hardcoded `mongodb://localhost:27017/your-db` and creates a sample user. Edit it locally before running and never commit real credentials.

Known verification baseline (checked 2026-11-26):

- `pnpm test`: 6 files, 78 tests pass.
- `pnpm lint`: 0 errors, 17 warnings (unused imports and unused `catch` bindings). Do not report pre-existing warnings as regressions.
- `pnpm build`: passes.
- `pnpm exec tsc --noEmit`: fails with TS2532 at `src/tests/security.test.ts:238`; do not attribute that failure to an unrelated change. A TS2307 in `.next/dev/types/validator.ts` about a page that no longer exists is stale dev output; the next `pnpm dev` regenerates it.

Before running `pnpm dev`, `pnpm seed`, or anything that writes to MongoDB, check which database `MONGO_DB_URI` points to without printing the value. A local `.env` may point to production; do not use it for experiments.

ESLint uses the flat configuration in `eslint.config.mjs`. `.eslintrc.json` is legacy and ignored by ESLint 9; do not edit it to change lint behavior. `README.md` is the Spanish setup guide for people; keep it in step with commands and environment variables, and treat this guide as authoritative when they differ.

pnpm delays newly released packages for seven days and rejects dependency provenance downgrades (`pnpm-workspace.yaml`). Trust downgrades are checked for packages released within 30 days, allowing older ecosystem packages that predate provenance support. Update security fixes before relying on that delay; do not bypass it without recording why. Tooling added under this policy must use a mature exact release until a newer release reaches the threshold; do not run `npx <pkg>@latest`.

## Map and working rules

| Area                                               | Start here                                       |
| -------------------------------------------------- | ------------------------------------------------ |
| Routes, route handlers, authentication             | `src/app/` and `src/app/AGENTS.md`               |
| React UI and quotation interactions                | `src/components/` and `src/components/AGENTS.md` |
| Domain, persistence, data access, shared utilities | `src/` and `src/AGENTS.md`                       |
| Seed data                                          | `scripts/seed.js`                                |
| Tests                                              | `src/tests/`                                     |

The normal data path is: page or client component -> repository in `src/data` -> `FetchService` -> route handler -> Mongoose model -> MongoDB. Server-rendered admin pages may call a repository with the custom session cookie to preload data. `/view/[slug]` is the exception: its page queries Mongoose directly.

- Use `@/` for imports from `src`; TypeScript is strict and has `noEmit` enabled.
- Preserve the existing Spanish product copy and visible status names unless the product request changes them. Agent guides stay in English; talk to the user in Spanish.
- Keep runtime behavior, API payloads, schemas, and UI calculations aligned when changing a domain rule. Add or update focused Vitest coverage for route/security behavior.
- Edit with the runtime's patch/edit tool and leave unrelated working-tree changes untouched (`skills-lock.json` is an untracked local file).
- Update the nearest `AGENTS.md` when changing a documented command, contract, invariant, or architectural boundary, and update the baseline above when it changes.

## Known open issues

The issues found in the 2026-11-26 review are fixed, each with a test. What remains from them:

- **Data edited before the multiplier fix.** Quotations saved through `EDIT_QUOTER` before `basePopulateQuoter()` projected `products.multiplier` were stored with `multiplier: 1`. Displays fall back to the catalogue type for those lines. No data migration was run; do not run one without the user's decision.
- **`MARK_PAID` under concurrency.** It checks `PENDIENTE` before incrementing `Sequence` and updates conditionally on `{ _id, status: "PENDIENTE" }`, so a repeated request cannot overwrite `orderNumber`. Two requests that pass the status check at the same moment still consume two `Sequence` values; only the first sets `orderNumber`.
- **`GET /api/quoter/[quoterNumber]`** now requires a session, but nothing in the repository calls it. Do not add consumers; removing it needs the user's decision.

Smaller UI items found while fixing the mobile menu, not fixed:

- **Scroll stays locked after resizing.** `layouts/sidebar.tsx` sets `document.body.style.overflow = "hidden"` while `mobileOpen` is true. If the window grows to `lg` with the drawer open, the drawer hides but the page cannot scroll until Escape closes it.
- **English copy in the admin shell.** The mobile drawer title reads "Quoter Online", and the theme and logout buttons in `layouts/header.tsx` have English `aria-label`s.

## Caution: unconfirmed / legacy code

`src/data/categories.repository.ts` and the Category UI (`template/Category/CategoryTable.tsx`, `template/Modal/Category/form.tsx`) reference `/admin/categories/api`, but no matching route or category model is present, and nothing imports `CategoryTable`. `ProductRepository.getProductsByCategory()` and `/admin/products/api/category/[id]` belong to the same legacy path. Trace actual consumers before extending, reviving, or deleting it.

`src/auth.ts` and `src/auth.config.ts` contain NextAuth configuration, while the active application flow uses the custom signed `session` cookie from `src/lib/session.ts`, checked by `src/proxy.ts` and `src/lib/dal.ts`. `FetchService` still reads a `next-auth.session-token` cookie in the browser, which the active flow never sets. Do not consolidate or remove either authentication path without an explicit migration.

## Optional local skills

`.agents/` and `.github/` are gitignored personal references, so they may be absent in other checkouts. When present and the runtime supports project skills, use the relevant guide under `.agents/skills/`:

| Work                                       | Skill                                                                                  |
| ------------------------------------------ | -------------------------------------------------------------------------------------- |
| App Router, route handlers, RSC boundaries | `next-best-practices` (also `next-cache-components`, `next-upgrade`)                   |
| React structure and performance            | `vercel-react-best-practices`, `vercel-composition-patterns`, `react-doctor`           |
| UI and styling                             | `frontend-design`, `impeccable`, `tailwind-css-patterns`, `ux-tailwind-best-practices` |
| Accessibility review                       | `accessibility`                                                                        |
| Advanced TypeScript types                  | `typescript-advanced-types`                                                            |

They are optional aids, not prerequisites for making a change, and this guide wins when they conflict. Run React Doctor through `pnpm run doctor`, not the `npx react-doctor@latest` command in `.github/react-doctor/`.
