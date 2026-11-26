# App Router, API, and Security Guide

This file applies to `src/app/`. Read the root and `src/AGENTS.md` first.

## Route orientation

| Route area                       | Behavior                                                                                   |
| -------------------------------- | ------------------------------------------------------------------------------------------ |
| `/`                              | Redirects to `/admin` or `/login` from the custom session                                  |
| `/login`                         | Uses the `authenticate` server action in `src/lib/actions.ts` (rate limited: 5/min per IP) |
| `/admin`                         | Status dashboard (server preload; column labels in `src/components/AGENTS.md`)             |
| `/admin/products`                | Catalogue table (server preload through `ProductRepository`)                               |
| `/admin/quoter`                  | New quotation form (server preload of products)                                            |
| `/admin/settings`                | Client page; edits the PAKET shipping cost                                                 |
| `/view/[slug]`                   | Quotation view; calls `verifySession()` itself; accepts `cotizacion-<number>`; queries Mongoose directly |
| `/api/quoter/[quoterNumber]`     | Authenticated JSON lookup with no in-repo consumer; do not add consumers                   |
| `/api/quoter/[quoterNumber]/pdf` | Authenticated PDF download endpoint                                                        |

`src/app/admin/layout.tsx` is a client component (header/sidebar state), so admin metadata cannot be exported from it. It owns `mobileOpen` and closes the mobile drawer when the pathname changes by adjusting state during render; drawer links also close it on tap. Do not close the drawer from an effect that depends on `mobileOpen`: that closed it the moment it opened.

### API handlers

| Handler                            | Methods                                            |
| ---------------------------------- | -------------------------------------------------- |
| `admin/products/api`               | GET active products, POST create, PUT update       |
| `admin/products/api/[id]`          | GET one, DELETE (soft: `active: false`)            |
| `admin/products/api/category/[id]` | GET by category (legacy; see root guide)           |
| `admin/quoter/api`                 | GET grouped by status, POST create, PATCH `action` |
| `admin/settings/api`               | GET (read-only default), PUT upsert                |

`PATCH admin/quoter/api` actions and their current guards:

| Action                  | Effect                                                     | Guard / validation                                   |
| ----------------------- | ---------------------------------------------------------- | ---------------------------------------------------- |
| `MARK_PAID`             | `PAGADO`, allocates `orderNumber`                          | Requires `PENDIENTE` before `Sequence`; conditional  |
| `START_ORDER`           | `EN PROCESO`                                               | Requires `PAGADO`                                    |
| `UPDATE_DATE_LIMIT`     | Sets or clears `dateLimit`                                 | `YYYY-MM-DD`, ISO datetime with offset, or `null`    |
| `DELETE`                | Soft delete: `active: false`, `ANULADO`                    | None on status                                       |
| `TOGGLE_PRODUCT`        | Flips `products[i].isFinished`; may auto-complete          | Index bounds; auto `COMPLETA` only from `EN PROCESO` |
| `TOGGLE_CUSTOM_PRODUCT` | Flips `customProducts[i].isFinished`; may auto-complete    | Same as above                                        |
| `SET_INVOICE`           | Sets `invoiceNumber`                                       | 1-50 chars, `[a-zA-Z0-9-]`                           |
| `UPDATE_SHIPPING`       | Sets shipping type/cost, shifts `totalAmount` by the delta | Cost ≥ 0; type in `PAKET`/`REGION`/`EVENTO`/`null`   |
| `EDIT_QUOTER`           | Replaces products, custom products, discount, shipping     | Zod schema; requires `PENDIENTE`                     |

`statusChanges` gets an entry for every status transition. Keep that when adding an action.

`src/proxy.ts` protects `/admin` and `/view`, but its matcher excludes `/api`. Every protected route handler must therefore perform its own session check. Admin pages that use cookies are deliberately dynamic; preserve `force-dynamic` where it prevents stale session-bound data.

## App Router conventions

- Pages are Server Components by default. Add `"use client"` only where browser state, effects, event handlers, or client-only libraries are required.
- In Next.js 16, request `params`, `cookies()`, and `headers()` are awaited where used in this codebase. Follow the local async signatures.
- Keep server data loading close to the page and pass serializable props to client components. Use `Suspense` fallbacks already present for slow admin data.
- Keep app-wide providers and metadata in `src/app/layout.tsx`; do not duplicate them in individual pages.

## Route-handler contract

- Start protected handlers with `getSession()` and return `unauthorizedResponse()` when absent.
- For every state-changing request, call `validateOrigin(request)` before persistence. Validate IDs with `isValidObjectId()` before querying Mongoose.
- Parse and validate JSON payloads with Zod 4 at the boundary. Validation errors go out under the existing `errors` key as `error.issues` (`ZodError.errors` no longer exists). Zod 4 applies `.default()` even inside `.optional()`, so a field that must stay `undefined` when omitted (product `extras`/`finishes`, which `PUT` must not wipe) uses `.optional()` alone; `src/tests/products-route.test.ts` covers it. Transforms such as `.trim()` run in declaration order, so put them before format checks like `.email()`. Return the existing JSON style (`success: boolean`, optional `message` / data) and appropriate 4xx/5xx statuses. Some older handlers use `msg` instead of `message` for validation errors; do not change an existing key without checking its consumers.
- Do not rename or remove fields in existing request or response payloads; add optional fields instead. Their consumers are the repositories in `src/data`, the dashboard cards, `/view/[slug]`, and both PDF renderers.
- Call `connectDB()` only after auth/origin checks. Use `safeErrorLog` rather than exposing server error details.
- Preserve action validation and status guards in `admin/quoter/api`. To extend quotation mutations, add the action to `VALID_ACTIONS` and a repository method in `src/data/quoter.repository.ts`.
- The quoter GET aggregation (`basePopulateQuoter`) projects an explicit field list. A new persisted quotation or line field is invisible to the dashboard until it is added there.
- `admin/settings/api` GET is read-only. When no settings document exists it returns the compatible in-memory default `{ shippingCost: 0 }`; only its CSRF-protected PUT may persist settings.
- Delivery dates are calendar values. Render them through `formatCalendarDate` with the UTC timezone so users west of UTC do not see the previous day.

## Authentication and documents

The active login flow is the custom signed `session` cookie (HS256 JWT, 24 h, `httpOnly`, `secure`, `sameSite: strict`) created by `authenticate()` / `createSession()`. `auth.ts` and `auth.config.ts` are parallel NextAuth code, not the default runtime path; inspect callers before changing either system.

PDF downloads use `lib/generateQuoterPdf.ts`. The protected PDF route populates product `name` and `types`; the browser quotation view populates the same data and must preserve multiplier and total fallback behavior. The PDF route has no `try/catch`, so a generation error surfaces as a framework 500.

## Tests

Route and security tests live in `src/tests/`. Vitest mocks must be declared before importing the module under test. Extend the existing PATCH action and security suites rather than requiring a real MongoDB instance for unit coverage.
