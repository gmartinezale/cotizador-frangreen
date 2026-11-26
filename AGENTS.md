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

- `pnpm test`: 4 files, 58 tests pass.
- `pnpm lint`: 0 errors, 17 warnings (unused imports and unused `catch` bindings). Do not report pre-existing warnings as regressions.
- `pnpm build`: passes.
- `pnpm exec tsc --noEmit`: fails with TS2532 at `src/tests/security.test.ts:238`; do not attribute that failure to an unrelated change.

ESLint uses the flat configuration in `eslint.config.mjs`. `.eslintrc.json` is legacy and ignored by ESLint 9; do not edit it to change lint behavior. `README.md` is partly outdated (it mentions Tailwind 3, pnpm 9, React Compiler, and NextAuth as the auth system); trust this guide and `package.json` over it.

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

These were found during review and are not fixed. Do not build on the faulty behavior; fix one only when asked, with a test.

1. **Stored `multiplier` is dropped on edit.** `basePopulateQuoter()` in `src/app/admin/quoter/api/route.ts` does not project `products.multiplier`, so dashboard data lacks it. `EditQuoterModal` sends those products back through `EDIT_QUOTER`, whose Zod schema defaults `multiplier` to 1 and persists it. Displays then fall back to the current catalogue type.
2. **Server-side repositories keep the first session token.** Repository `instance(token)` and `FetchService._get(token)` are process-wide singletons, so the token passed on later server renders is ignored once an instance exists. Server preloads can run with an older (possibly expired) `session` cookie. See `src/AGENTS.md`.
3. **`MARK_PAID` has no status guard.** It increments the order `Sequence` and sets `PAGADO` from any status, so a repeated request burns an order number and overwrites `orderNumber`.
4. **`GET /api/quoter/[quoterNumber]` is unauthenticated** and returns the full quotation by sequential number. No code in the repository calls it. Do not add consumers; adding auth or removing it needs the user's decision.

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
