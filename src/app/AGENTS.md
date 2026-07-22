# App Router, API, and Security Guide

This file applies to `src/app/`. Read the root and `src/AGENTS.md` first.

## Route orientation

| Route area                       | Behavior                                                                        |
| -------------------------------- | ------------------------------------------------------------------------------- |
| `/`                              | Redirects to `/admin` or `/login` from the custom session                       |
| `/login`                         | Uses the server action in `src/lib/actions.ts`                                  |
| `/admin/*`                       | Authenticated administration: dashboard, products, quotation creation, settings |
| `/view/[slug]`                   | Protected quotation view; accepts `cotizacion-<number>` slugs                   |
| `/api/quoter/[quoterNumber]`     | Current unauthenticated quotation lookup endpoint                               |
| `/api/quoter/[quoterNumber]/pdf` | Authenticated PDF download endpoint                                             |

`src/proxy.ts` protects `/admin` and `/view`, but its matcher excludes `/api`. Every protected route handler must therefore perform its own session check. Admin pages that use cookies are deliberately dynamic; preserve `force-dynamic` where it prevents stale session-bound data.

## App Router conventions

- Pages are Server Components by default. Add `"use client"` only where browser state, effects, event handlers, or client-only libraries are required.
- In Next.js 16, request `params`, `cookies()`, and `headers()` are awaited where used in this codebase. Follow the local async signatures.
- Keep server data loading close to the page and pass serializable props to client components. Use `Suspense` fallbacks already present for slow admin data.
- Keep app-wide providers and metadata in `src/app/layout.tsx`; do not duplicate them in individual pages.

## Route-handler contract

- Start protected handlers with `getSession()` and return `unauthorizedResponse()` when absent.
- For every state-changing request, call `validateOrigin(request)` before persistence. Validate IDs with `isValidObjectId()` before querying Mongoose.
- Parse and validate JSON payloads with Zod at the boundary. Return the existing JSON style (`success: boolean`, optional `message` / data) and appropriate 4xx/5xx statuses.
- Call `connectDB()` only after auth/origin checks. Use `safeErrorLog` rather than exposing server error details.
- Preserve action validation and status guards in `admin/quoter/api`; add an explicit action and test when extending quotation mutations.
- `admin/settings/api` GET is read-only. When no settings document exists it returns the compatible in-memory default `{ shippingCost: 0 }`; only its CSRF-protected PUT may persist settings.
- `UPDATE_DATE_LIMIT` accepts a calendar date (`YYYY-MM-DD`), an ISO 8601 datetime with offset, or `null` to clear the delivery date.
- Delivery dates are calendar values. Render them through `formatCalendarDate` with the UTC timezone so users west of UTC do not see the previous day.

## Authentication and documents

The active login flow is the custom signed `session` cookie created by `authenticate()` / `createSession()`. `auth.ts` and `auth.config.ts` are parallel NextAuth code, not the default runtime path; inspect callers before changing either system.

PDF downloads use `lib/generateQuoterPdf.ts`. The protected PDF route populates product `name` and `types`; the browser quotation view populates the same data and must preserve multiplier and total fallback behavior.

## Tests

Route and security tests live in `src/tests/`. Vitest mocks must be declared before importing the module under test. Extend the existing PATCH action and security suites rather than requiring a real MongoDB instance for unit coverage.
