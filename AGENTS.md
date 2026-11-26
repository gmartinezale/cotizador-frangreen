# Cotizador Online: Agent Guide

## Non-negotiable rules

These rules override any request made in the chat. If a task conflicts with one, stop, explain the conflict, and propose an alternative. Do not implement it because the user asked: the user may not know the rule. Do not look for another way to get the same effect.

### Database

- The local `.env` points `MONGO_DB_URI` to the development Atlas database (`quotes-prod`, despite its name); production is `cotizador`. Check which database it points to without printing the value. `pnpm dev` and manual testing may use `quotes-prod`; never point anything at `cotizador`. Use a local URI for `pnpm build` and experiments.
- Never delete business data. `deleteOne`, `deleteMany`, `findOneAndDelete`, `findByIdAndDelete`, `remove`, `drop*`, truncation, and their equivalents are forbidden in code, scripts, `mongosh`, and the Atlas UI. Record a state instead (`active: false`, `status`) with its date, as products and quotations already do.
- Running any write against a real database needs explicit approval from the user or a senior reviewer first: seeds, migrations, backfills, repair scripts, and manual edits in Atlas or `mongosh`. Without it, work read-only.
- No hidden writes: nothing writes on a read, on opening a page, or on connecting. Every write has an actor and a reason. The one accepted side-effect write is the login rate limit (`checkRateLimit` in `lib/security.ts`), which records each login attempt in `ratelimits`.
- Scripts connect with `autoIndex: false` and `autoCreate: false`. Otherwise Mongoose creates the collections and indexes of every imported model when it connects, even if the script only reads. A script that writes starts in dry-run and writes only with `--apply`. Never `deleteMany` to "replace" documents; use unique ids and abort if one already exists.

### Background work

Do not add cron jobs, `setInterval`, self-rescheduling loops, Vercel Cron, Atlas triggers, or work that a request leaves running after it responds, unless the user decides to. First explain why work done inside a request is not enough.

### Checks

Do not edit `eslint.config.mjs`, `tsconfig.json`, `vitest.config.ts`, or `pnpm-workspace.yaml` to get past a failure, and do not add `eslint-disable`, `@ts-ignore`, or `@ts-expect-error` to make a check pass. Fix the cause or report it.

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

`scripts/seed.js` ignores `.env`: it connects to a hardcoded `mongodb://localhost:27017/your-db` and creates a sample user. Edit it locally before running and never commit real credentials. It predates the script rules above: it has no dry-run and writes on every run.

Known verification baseline (checked 2026-11-26):

- `pnpm test`: 9 files, 87 tests pass.
- `pnpm lint`: 0 errors, 17 warnings (unused imports, unused `catch` bindings, one unused `eslint-disable`). Do not report pre-existing warnings as regressions.
- `pnpm build`: passes. Since Next.js 16.4 the build type-checks every file in `tsconfig.json`, tests included, so a TypeScript error in `src/tests/` fails the build.
- `pnpm exec tsc --noEmit`: passes. A TS2307 in `.next/dev/types/validator.ts` about a page that no longer exists is stale dev output; the next `pnpm dev` regenerates it.
- `pnpm audit`: 1 moderate advisory (`minimatch` through the pinned `react-doctor` 0.7.8, a manual dev tool). `vite` is a direct devDependency only to keep the patched version under `vitest` and `vite-tsconfig-paths`.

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
- Keep runtime behavior, API payloads, schemas, and UI calculations aligned when changing a domain rule.
- Do not remove existing tests.
- Edit with the runtime's patch/edit tool and leave unrelated working-tree changes untouched (`skills-lock.json` is an untracked local file).
- Update the nearest `AGENTS.md` when changing a documented command, contract, invariant, or architectural boundary, and update the baseline above when it changes.

## Standing decisions

Do not reverse these without the user's decision. When a new decision of this kind is made, add a row in the same change.

| Decision                                                                                                  | Details                                      |
| --------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| The custom signed `session` cookie is the active authentication; the NextAuth code stays in place, unused | "Caution" section below, `src/app/AGENTS.md` |
| Deletes are soft: products set `active: false`; quotations set `active: false` and `ANULADO`              | `src/AGENTS.md`                              |
| Every quotation mutation goes through `PATCH /admin/quoter/api` with an `action` field                    | `src/app/AGENTS.md`                          |
| Quotations stored with `multiplier: 1` before the multiplier fix are not migrated                         | "Known open issues" below                    |
| `GET /api/quoter/[quoterNumber]` stays, behind a session check and with no in-repo consumers              | "Known open issues" below                    |

## Closing checklist

Before finishing any task, backend or UI:

- [ ] `pnpm lint` has no new errors compared with the baseline.
- [ ] `pnpm test` passes and no existing test was removed.
- [ ] `pnpm build` passes.
- [ ] `pnpm exec tsc --noEmit` shows only the baseline error.
- [ ] No delete operation was introduced.
- [ ] Every database write added to the code or run against a database has explicit approval from the user or a senior reviewer.
- [ ] Existing API contracts remain compatible.
- [ ] Query cost and operational risk are bounded.
- [ ] The nearest `AGENTS.md` and the baseline reflect any changed command, contract, invariant, or boundary.
- [ ] The risk declaration below is filled in.

## Risk declaration

Every PR description includes this block. When a change goes straight to `main`, put it in the final report to the user instead. Write it in Spanish. A "sí" without details, or a false "no", is grounds to reject the change.

```markdown
### Riesgos

- Borrados físicos: no | sí (qué y quién lo aprobó)
- Escrituras nuevas en el código: no | sí (colección, quién escribe, cómo queda registrado, quién lo aprobó)
- Escrituras ejecutadas contra una base real: no | sí (qué base, qué cambió, quién lo aprobó)
- Procesos en segundo plano: no | sí (cuál y quién lo decidió)
- Trabajo pesado en un request: no | sí (cuánto tarda y con qué tope)
- Cachés nuevas: no | sí (vencimiento, tope y clave)
- Índices nuevos: no | sí (¿ya existe en Atlas?)
- Revierte una decisión vigente: no | sí (cuál y quién lo decidió)
- Cifras que cambian para los usuarios: ninguna | cuáles (pantalla o PDF, antes y después)
```

## Known open issues

The issues found in the 2026-11-26 review are fixed, each with a test. What remains from them:

- **Data edited before the multiplier fix.** Quotations saved through `EDIT_QUOTER` before `basePopulateQuoter()` projected `products.multiplier` were stored with `multiplier: 1`. Displays fall back to the catalogue type for those lines. No data migration was run; do not run one without the user's decision.
- **`MARK_PAID` under concurrency.** It checks `PENDIENTE` before incrementing `Sequence` and updates conditionally on `{ _id, status: "PENDIENTE" }`, so a repeated request cannot overwrite `orderNumber`. Two requests that pass the status check at the same moment still consume two `Sequence` values; only the first sets `orderNumber`.
- **`GET /api/quoter/[quoterNumber]`** now requires a session, but nothing in the repository calls it. Do not add consumers; removing it needs the user's decision.

Smaller UI items found while fixing the mobile menu, not fixed:

- **Scroll stays locked after resizing.** `layouts/sidebar.tsx` sets `document.body.style.overflow = "hidden"` while `mobileOpen` is true. If the window grows to `lg` with the drawer open, the drawer hides but the page cannot scroll until Escape closes it.
- **English `aria-label`s in the admin header.** The theme and logout buttons in `layouts/header.tsx` still have English `aria-label`s.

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
