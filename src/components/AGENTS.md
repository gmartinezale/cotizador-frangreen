# Component and UI Guide

This file applies to `src/components/`. Read the root and `src/AGENTS.md` first.

## Component map

| Area         | Responsibility                                             |
| ------------ | ---------------------------------------------------------- |
| `elements/`  | Shared primitives such as table and toast                  |
| `layouts/`   | Admin header and sidebar (`loading.tsx` is unused)         |
| `providers/` | HeroUI and theme providers                                 |
| `template/`  | Feature UI for login, catalogue, quotations, and dashboard |
| `skeletons/` | Loading states paired with server-page Suspense boundaries |

Feature components fetch or mutate through repositories in `src/data`; do not call Mongoose or server-only utilities from a client component.

## UI conventions

- Interactive components use `"use client"`. Keep server-only work in pages, route handlers, or `src/lib`.
- Use HeroUI components and Heroicons before introducing another UI dependency. The root `ThemeProvider` supplies HeroUI and `next-themes` with class-based light/dark themes; include `dark:` styles with new surfaces and text.
- Styling uses Tailwind CSS 4 via `src/app/globals.css` and the existing HeroUI Tailwind config. Reuse current spacing, rounded panels, responsive breakpoints, and semantic color patterns instead of adding global CSS for one component.
- UI text is Spanish. Preserve responsive behavior from narrow mobile layouts through desktop admin views.
- Theme-dependent styles in server-rendered client components use the `dark:` variant or CSS variables switched by the `dark` class, not `useTheme()`: its value is unknown during SSR, so JS-picked colors cause hydration mismatches. `elements/Table/Table.tsx` defines its MUI colors as `--table-*` variables on its wrapper for this reason.
- Forms use React Hook Form and `Controller` where appropriate. Report mutation outcomes through `ToastContext`; keep loading, error, and disabled states explicit.

## Dashboard columns

`template/Dashboard/QuoterDashboard.tsx` renders one column per status. The visible labels do not match the status names, so map user requests carefully:

| Column title (UI)         | Status       | Card component  | Main actions                                              |
| ------------------------- | ------------ | --------------- | --------------------------------------------------------- |
| "Cotizaciones Pendientes" | `PENDIENTE`  | `PendingCard`   | Mark paid, edit (`EditQuoterModal`), shipping, annul, PDF |
| "Pendientes"              | `PAGADO`     | `PaymentCard`   | Start order, invoice number, delivery date, PDF           |
| "En Proceso"              | `EN PROCESO` | `OrderCard`     | Toggle items finished, shipping, date, invoice, PDF       |
| "Completadas"             | `COMPLETA`   | `CompletedCard` | PDF                                                       |

When the user says "pendientes", confirm whether they mean unpaid quotations or paid orders not yet started.

## Quotation UI consistency

`template/Quoter/Create.tsx` (with `components/ProductForm`, `ExtraProducts`, `CustomProductForm`, `TotalAmount`), `template/Dashboard/EditQuoterModal.tsx`, the dashboard cards, `QuoterPDFView.tsx`, and `lib/generateQuoterPdf.ts` present the same business data. When changing one of these concepts, inspect all affected renderers:

- catalogue products, type, optional finish, extras, amount, and multiplier;
- custom products;
- subtotal, discount, delivery type/cost, and final total (including the IVA breakdown in both PDF renderers);
- product completion and quotation status.

The visible total is: catalogue lines plus extras plus custom products, minus percentage discount, plus PAKET shipping. `REGION` and `EVENTO` display delivery context but normally do not add cost. Display produced units as amount × multiplier while retaining line-price semantics.

There is no shared calculation module. The discount/total formula is duplicated in `Create.tsx`, `TotalAmount.tsx`, `EditQuoterModal.tsx`, `QuoterPDFView.tsx`, and `generateQuoterPdf.ts`, and multiplier resolution is duplicated in `OrderCard.tsx`, `EditQuoterModal.tsx`, `QuoterPDFView.tsx`, and `generateQuoterPdf.ts`. Change every copy together, or extract a shared helper as part of the requested change.

Catalogue lines in `Create.tsx` and `EditQuoterModal.tsx` render by index. `ProductForm` therefore keeps no selection in component state: the product, type, finish and available extras are derived on every render from the line data through `Quoter/components/catalogLine.ts` (types and finishes match by `description`, like the multiplier fallback), and its `Select`s are controlled with `selectedKeys`. Do not reintroduce per-index state or index-keyed maps for a line; they stay with the position when an earlier line is removed. `src/tests/catalog-line.test.ts` covers the derivation and `Modal/Product/copyProductType.ts` (which must carry `multiplier`).

`FetchService` resolves 4xx/5xx responses as JSON instead of throwing, so a mutation must check `success` before showing a success toast.

Shipping labels and options come from `SHIPPING_LABELS` / `SHIPPING_OPTIONS` in `src/entities/Quoter.ts`; the PAKET cost comes from `SettingsRepository`. Format money with `utils/formatCurrency`, delivery dates with `formatCalendarDate`, and timestamps with `formatChileDate`.

After a mutation, dashboard cards call `router.refresh()` to reload the server-preloaded columns; follow that pattern instead of patching local lists.

## Accessibility and quality

- Use native buttons for actions, labels for controls, meaningful loading/error feedback, and keyboard-reachable dialogs and controls. Do not encode meaning by color alone.
- Keep modals, tables, and forms usable on mobile and in both themes.
- If available, consult the UI skills listed in the root guide (for example `.agents/skills/frontend-design`, `tailwind-css-patterns`, or `accessibility`) for substantial UI work; their use is optional.

## Legacy caution

The Category components (`template/Category/CategoryTable.tsx`, `template/Modal/Category/form.tsx`) are tied to the unconfirmed category repository/API described in the root guide, and nothing imports `CategoryTable`. Do not use them as a template for new catalogue functionality without first confirming the backend contract.

`template/Dashboard/CardQuoters.tsx` and `template/Dashboard/ModalDetailQuoter.tsx` are an older dashboard card and its detail modal: nothing imports `CardQuoters`, and only `CardQuoters` imports `ModalDetailQuoter`. They still hold their own copy of the multiplier logic. Do not treat them as live renderers or extend them; the active cards are the four in the dashboard table above. `layouts/loading.tsx` is also unused (it is not an App Router `loading.tsx`, since it lives outside `src/app/`).

Deleting any of these unused files needs the user's approval.
