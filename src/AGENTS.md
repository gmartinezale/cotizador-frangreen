# Source Architecture and Domain Rules

This file adds rules for everything under `src/`; also read the root `AGENTS.md`.

## Layers and dependency direction

| Layer                       | Responsibility                                                                   |
| --------------------------- | -------------------------------------------------------------------------------- |
| `entities/`                 | Application-facing TypeScript shapes and domain constants                        |
| `interfaces/`               | Reusable Mongoose subdocument interfaces and schemas                             |
| `models/`                   | Mongoose collections, indexes, defaults, and persistence constraints             |
| `lib/`                      | Server-only sessions, Mongo connection, security, PDF generation, server actions |
| `config/fetch.ts` + `data/` | Browser/server fetch wrapper and route-oriented repositories                     |
| `app/`                      | Pages and HTTP route handlers                                                    |
| `components/`               | Interactive presentation and form state                                          |

Use entities for shared TypeScript contracts and models for database enforcement. A change to persisted quotation or product data normally requires reviewing the entity, Mongoose model/interface, API Zod schema, repository payload, UI calculation, PDF/view rendering, and tests. Do not silently add fields with `any` just to cross a layer boundary.

## Quotation invariants

- Statuses are `PENDIENTE`, `PAGADO`, `EN PROCESO`, `COMPLETA`, and `ANULADO`. The expected production path is pending -> paid -> in progress -> complete. Deletion is a soft delete (`active: false`) that also sets `ANULADO`.
- `MARK_PAID` allocates the `orderNumber` from `Sequence`; quotation numbers also come from `Sequence` (both counters default to 1000 before their first increment).
- A quotation becomes `COMPLETA` only when every catalogue product and custom product is finished while it is `EN PROCESO`.
- Quotation subtotal is catalogue line price × amount, plus each extra price × amount, plus custom products. Apply the percentage discount, then add shipping. `shippingCost` is a quotation snapshot; only `PAKET` normally adds its configured cost, while `REGION` and `EVENTO` are zero-cost delivery modes.
- `multiplier` means produced/displayed units per entered unit. It does not replace the stored line-price calculation. Prefer the stored multiplier; older quotations may fall back to the matching catalogue type by description.
- The API persists `totalAmount`, while both PDF renderers recompute displayed totals from line items. Keep create/edit/dashboard/PDF calculations in lockstep.

## Shared server behavior

- `lib/mongo.ts` owns the cached Mongoose connection; call `connectDB()` before model access.
- `lib/session.ts`, `lib/dal.ts`, and `lib/security.ts` are server-only. Preserve the HTTP-only signed `session` cookie and use `safeLog` / `safeErrorLog` for server diagnostics.
- Repositories are thin clients for existing route handlers. Keep their methods and returned payload expectations synchronized with their routes.
- `generateQuoterPdf.ts` is the source for downloadable PDF bytes; the React PDF view is a separate browser-facing rendering path.

## Domain-change checklist

1. Preserve Mongo constraints and migration compatibility for existing documents.
2. Validate untrusted request data at the route boundary with Zod.
3. Recalculate or snapshot dependent quotation fields consistently.
4. Update a focused test in `src/tests/` when a route action or security rule changes.

## Testing and change completion

- Do not remove existing tests.
- When adding logic, prefer focused tests that follow the current patterns in `src/tests/`.

## Backend completion criteria

Before completing a backend task, verify:

- [ ] `pnpm lint` has no new errors.
- [ ] `pnpm test` has no broken tests.
- [ ] `pnpm build` completes without TypeScript errors.
- [ ] No delete operations were introduced.
- [ ] Every potential database write or update has received explicit senior review.
- [ ] Existing contracts remain compatible.
- [ ] Query costs and operational risks are bounded.
