# Source Architecture and Domain Rules

This file adds rules for everything under `src/`; also read the root `AGENTS.md`.

## Layers and dependency direction

| Layer                       | Responsibility                                                                          |
| --------------------------- | --------------------------------------------------------------------------------------- |
| `entities/`                 | Application-facing TypeScript shapes and domain constants                               |
| `interfaces/`               | Reusable Mongoose subdocument interfaces and schemas                                    |
| `models/`                   | Mongoose collections, indexes, defaults, and persistence constraints                    |
| `lib/`                      | Server-only sessions, Mongo connection, security, PDF generation, server actions        |
| `config/fetch.ts` + `data/` | Browser/server fetch wrapper and route-oriented repositories                            |
| `utils/`                    | Pure formatters: currency, calendar dates, Chile-time timestamps (`theme.ts` is unused) |
| `proxy.ts`                  | Next.js 16 proxy (former middleware): session redirect for `/admin` and `/view`         |
| `app/`                      | Pages and HTTP route handlers                                                           |
| `components/`               | Interactive presentation and form state                                                 |
| `tests/`                    | Vitest suites; each file mocks its models (`setup.ts` only stubs `server-only`)         |

Use entities for shared TypeScript contracts and models for database enforcement. A change to persisted quotation or product data normally requires reviewing the entity, Mongoose model/interface, API Zod schema, repository payload, UI calculation, PDF/view rendering, and tests. Do not silently add fields with `any` just to cross a layer boundary.

## Quotation invariants

- Statuses are `PENDIENTE`, `PAGADO`, `EN PROCESO`, `COMPLETA`, and `ANULADO`. The expected production path is pending -> paid -> in progress -> complete. Deletion is a soft delete (`active: false`) that also sets `ANULADO`.
- `MARK_PAID` allocates the `orderNumber` from `Sequence`; quotation numbers also come from `Sequence`. Both counters live in one document, incremented with an upserting `$inc`. The schema default of 1000 applies only to a counter that is not being incremented when the document is first created, so do not assume a 1000 floor on an empty database.
- A quotation becomes `COMPLETA` only when every catalogue product and custom product is finished while it is `EN PROCESO`.
- `EDIT_QUOTER` is allowed only while `PENDIENTE` and replaces `products` and `customProducts` wholesale, so the client must send every persisted field back. `EditQuoterModal` spreads the loaded lines, so every line field it needs (including `multiplier`) must be projected by `basePopulateQuoter`.
- Quotation subtotal is catalogue line price × amount, plus each extra price × amount, plus custom products. Apply the percentage discount, then add shipping. `shippingCost` is a quotation snapshot; only `PAKET` normally adds its configured cost, while `REGION` and `EVENTO` are zero-cost delivery modes. `UPDATE_SHIPPING` adjusts the stored `totalAmount` by the shipping delta instead of recomputing it.
- Prices are CLP and already include 19% IVA. Both PDF renderers derive `neto = round(total / 1.19)` and `iva = total - neto`; do not add IVA on top.
- `multiplier` means produced/displayed units per entered unit. It does not replace the stored line-price calculation. Resolution order: the stored line multiplier when it is greater than 1, else the catalogue type whose `description` matches `productType.description`, else 1. Every API read that feeds an editor must project `multiplier`.
- The API persists `totalAmount`, while both PDF renderers recompute displayed totals from line items. Keep create/edit/dashboard/PDF calculations in lockstep.
- Delivery `dateLimit` is a calendar value: render it with `utils/formatCalendarDate` (UTC). Instants such as `createdAt` and `statusChanges[].date` use `utils/formatChileDate` (`America/Santiago`).

## Shared server behavior

- `lib/mongo.ts` owns the cached Mongoose connection; call `connectDB()` before model access.
- `lib/session.ts`, `lib/dal.ts`, and `lib/security.ts` are server-only. Preserve the HTTP-only signed `session` cookie and use `safeLog` / `safeErrorLog` for server diagnostics.
- Do not change the connection setup in `lib/mongo.ts`, the session handling in `lib/session.ts`, the helpers in `lib/security.ts`, or the redirect flow in `proxy.ts` without the user's confirmation.
- Repositories are thin clients for existing route handlers. Keep their methods and returned payload expectations synchronized with their routes. All quotation mutations go through one `PATCH /admin/quoter/api` with an `action` field; add a repository method per new action.
- In the browser, call `XRepository.instance()` without a token: it returns a process-wide singleton and the same-origin `session` cookie is sent automatically. On the server, `instance(token)` builds a new, uncached repository and `FetchService` on every call, so each render sends its own `session` cookie. Never cache, share, or mutate a token-bound instance (`src/tests/repository-token.test.ts` covers this).
- Product and quotation deletes are soft: products set `active: false`; quotations set `active: false` and `ANULADO`. Do not introduce hard deletes.
- Models guard against hot-reload re-registration in different ways: `Quoter` deletes and rebuilds, `Product` overwrites, `User` and `Sequence` use `try { model(name) } catch`, and `Settings` and `RateLimit` reuse `models.X`. Follow the pattern already in the model you touch.
- `generateQuoterPdf.ts` is the source for downloadable PDF bytes; the React PDF view is a separate browser-facing rendering path.

## Domain-change checklist

1. Preserve Mongo constraints and migration compatibility for existing documents.
2. Validate untrusted request data at the route boundary with Zod.
3. Recalculate or snapshot dependent quotation fields consistently.

The closing checklist and the risk declaration are in the root `AGENTS.md`.

## Queries and caching

- Paginate and bound new listings. The current listings (`GET /admin/quoter/api` and `GET /admin/products/api`) return every matching document; do not change their response shape without the user's decision.
- Use projections (`select`, `$project`) and `lean()` when documents do not need hydration.
- Avoid N+1 queries: batch with `$in`, an aggregation, or a single `populate`.
- Set `maxTimeMS` on heavy queries and aggregations.
- In-memory caches need a TTL and a maximum number of entries, with one key per entity. Never cache session-bound data or a token-bound repository.
- Use timeouts and bounded retries only for transient failures.
- When you find an optimization (query, index, or cost), propose it with its impact, effort, and risk instead of applying it unasked.
