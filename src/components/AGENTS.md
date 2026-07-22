# Component and UI Guide

This file applies to `src/components/`. Read the root and `src/AGENTS.md` first.

## Component map

| Area         | Responsibility                                             |
| ------------ | ---------------------------------------------------------- |
| `elements/`  | Shared primitives such as table and toast                  |
| `layouts/`   | Admin header, sidebar, and loading UI                      |
| `providers/` | HeroUI and theme providers                                 |
| `template/`  | Feature UI for login, catalogue, quotations, and dashboard |
| `skeletons/` | Loading states paired with server-page Suspense boundaries |

Feature components fetch or mutate through repositories in `src/data`; do not call Mongoose or server-only utilities from a client component.

## UI conventions

- Interactive components use `"use client"`. Keep server-only work in pages, route handlers, or `src/lib`.
- Use HeroUI components and Heroicons before introducing another UI dependency. The root `ThemeProvider` supplies HeroUI and `next-themes` with class-based light/dark themes; include `dark:` styles with new surfaces and text.
- Styling uses Tailwind CSS 4 via `src/app/globals.css` and the existing HeroUI Tailwind config. Reuse current spacing, rounded panels, responsive breakpoints, and semantic color patterns instead of adding global CSS for one component.
- UI text is Spanish. Preserve responsive behavior from narrow mobile layouts through desktop admin views.
- Forms use React Hook Form and `Controller` where appropriate. Report mutation outcomes through `ToastContext`; keep loading, error, and disabled states explicit.

## Quotation UI consistency

`template/Quoter/Create.tsx`, `template/Dashboard/EditQuoterModal.tsx`, dashboard cards, `QuoterPDFView.tsx`, and `lib/generateQuoterPdf.ts` present the same business data. When changing one of these concepts, inspect all affected renderers:

- catalogue products, type, optional finish, extras, amount, and multiplier;
- custom products;
- subtotal, discount, delivery type/cost, and final total;
- product completion and quotation status.

The visible total is: catalogue lines plus extras plus custom products, minus percentage discount, plus PAKET shipping. `REGION` and `EVENTO` display delivery context but normally do not add cost. Display produced units as amount × multiplier while retaining line-price semantics.

## Accessibility and quality

- Use native buttons for actions, labels for controls, meaningful loading/error feedback, and keyboard-reachable dialogs and controls. Do not encode meaning by color alone.
- Keep modals, tables, and forms usable on mobile and in both themes.
- If available, consult `.agents/skills/frontend-design`, `.agents/skills/tailwind-css-patterns`, or `.agents/skills/accessibility` for substantial UI work; their use is optional.

## Legacy caution

The Category components are tied to the unconfirmed category repository/API described in the root guide. Do not use them as a template for new catalogue functionality without first confirming the backend contract.
