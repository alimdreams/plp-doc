# Contract: Branded "Page Not Found" Page

This contract covers what the site promises to visitors and crawlers for any missing address. Values
come from [data-model.md](../data-model.md).

## 1. Triggers

| Request | Boundary that renders | Owner of the trigger |
|---|---|---|
| Any path that matches no route (e.g. `/ruta-que-no-existe`) | `app/not-found.tsx` | Next routing |
| `/subastas/{uid}`, `/subastas-sobre-cerrado/{uid}`, `/subastas-multiples/{uid}` with malformed `uid` or upstream 404 | `app/(public)/not-found.tsx` (inside the `(public)` layout) | Parallel task (`notFound()` in each page) |
| Any other `(public)` page calling `notFound()` (`/blog/{slug}`, `/quiero-vender/paso/{step}`) | `app/(public)/not-found.tsx` | Existing pages |
| `(standalone)` pages calling `notFound()` | `app/not-found.tsx` (side effect, research R9) | Existing pages |

**Not triggers** (FR-009): backend errors other than "does not exist" keep the route's `error.tsx`
behavior. The redirect rules in `next.config.ts` (for example `/subastas/{uid}/{rest}` → `/subastas`)
still run before routing.

## 2. HTTP

| Aspect | Contract |
|---|---|
| Status | `404`. Never `200`, never a `3xx` |
| Location | The URL stays as requested (no redirect) |
| Body | HTML document with the UI below |

## 3. Head

| Element | Contract |
|---|---|
| `<title>` | `Página no encontrada | Pasa La Posta` |
| `<meta name="robots">` | At least one. **Every** robots meta contains `noindex`. Ours reads `noindex, follow`; Next may add its own `noindex` |
| `<link rel="canonical">` | Absent |
| `og:*` | Not required (inherits nothing page-specific) |

## 4. UI (top to bottom, horizontally centered)

| # | Element | Contract |
|---|---|---|
| 0 | Site header | **Absent** (owner decision 2026-11-24): no header, menu, footer or WhatsApp widget |
| 1 | Content area | Background `#F5F6F8`. Fills the viewport (`min-h-dvh`), content vertically and horizontally centered |
| 2 | Illustration | `<img alt="">` of `/images/not-found/not-found-auction.svg`. At most 760 px wide. Scales to the available width. Not announced by assistive technology |
| 3 | Heading | `<h1>` `¡Ups... 404!`, large and bold. The only `h1` on the page |
| 4 | Subtitle | `<p>` `La página que buscas no existe o ya no está disponible.`, grey (`--text-secondary`) |
| 5 | Link | `<a href="/">Volver al inicio</a>`, plain text style in `--primary`, extra space above |
| 6 | Site footer | **Absent** (owner decision 2026-11-24) |

No site chrome at all (owner decision 2026-11-24): no `ProfileRequiredGate` and no `WhatsappWidget`.
Implementation (CSS, owner-approved 2026-11-24): the `(public)` layout marks each chrome element with
`data-site-chrome` (wrapper `display: contents`); `NotFoundContent` root has `data-not-found`; `app/globals.css`
rule `body:has([data-not-found]) [data-site-chrome] { display: none !important; }` hides them. Next renders a
route-level `notFound()` inside the `(public)` layout, so the chrome is in the DOM and hidden, not removed.

Landmarks: exactly one `<main>` on every 404 page (reinstated 2026-11-24, plan.md decision 7). On `(public)`
paths it is the layout's `<main>`; `app/(public)/not-found.tsx` renders no `<main>` so it never nests one.
On unmatched URLs `app/not-found.tsx` renders the `<main>`.

## 5. Responsive and accessibility

- No horizontal scroll at 320, 768, 992 and 1440 px
  (`document.documentElement.scrollWidth <= viewport width`).
- Contrast against `#F5F6F8`: heading ≈ 14 : 1, subtitle ≈ 6.1 : 1, link ≈ 5.3 : 1 (WCAG AA).
- Without the image (blocked or failed), items 3–5 still render and work.
- Breakpoint variants only `min-[768px]:`, `min-[992px]:`, `min-[1200px]:`.

## 6. Module surface

`features/not-found/index.ts` exports exactly:

| Export | Kind | Used by |
|---|---|---|
| `NotFoundContent` | Server Component, no props | `app/not-found.tsx`, `app/(public)/not-found.tsx` |
| `notFoundMetadata` | `Metadata` | `export const metadata = notFoundMetadata` in both route files |
