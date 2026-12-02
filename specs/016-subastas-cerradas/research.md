# Research: Subastas a sobre cerrado (sealed-offer auctions)

**Feature**: `016-subastas-cerradas` | **Date**: 2026-09-24

Builds on everything `015-subastas` decided (its research R1–R18 are
binding here and are cited as "015 R*n*"): `features/auctions` as the
single domain module with a client-safe `index.ts` and a server-only
`server.ts` (015 T028 deviation), `AUCTIONS_API_MODE` (015 R14), Lima time
helpers (015 R5), `useCountdown` with the 60 s early flip, the card and
list shell, the detail shell pieces, dialogs, favorites, visit tracker,
viewer Route Handler pattern (015 R8), `sanitizeDocumentHtml` (015 R12),
metadata + sitemap mechanism (015 R13), E2E and builds on port 3100 only.
015 learned decisions reused verbatim: badge breakpoint **992px**
(`BADGE_MOBILE_BREAKPOINT`), base prices `USD 3,200` (`formatPrice`) and
guarantees `USD 200.00` (`formatUsd`), a first render whose upstream read
fails answers the static 500 page built from `app/global-error.tsx` ("No
pudimos cargar esta página." + retry), mock viewer defaults outside the
fixtures (`liked/warranty` false), list page 1 always from the server's
`initialData`, never `pkill` by name (only the `:3100` PID). Only what is
new or different is recorded here.

**Sources**:
- Spec `specs/016-subastas-cerradas/spec.md` (FR-001–FR-024, SC-001–SC-009).
- `specs/_source-maps/auctions.md` §1, §2.1, §2.4, §4, §5, §6.2, §6.4,
  §7, §8, MR1–MR13 (cited as "map §n").
- Legacy Angular: `pages/closed/single/index.component.{ts,html}`,
  `components/modal-map/index.component.{ts,html}`,
  `components/modal-help/*`, `pages/index.service.ts`,
  `core/services/api/api.service.ts`, `@core/utils#showErrors`.
- Code read: `features/auctions/{index,server,kinds,constants,client,writes,actions,mode,types,sitemap}.ts`,
  `features/auctions/components/{auction-card,list/*,detail/*,online/*,dialogs/*,favorite-button}.tsx`,
  `features/auctions/hooks/{use-viewer,use-favorite-toggle,use-countdown}.ts`,
  `features/auctions/mocks/*`, `app/(public)/subastas/**`,
  `app/api/auctions/**`, `app/global-error.tsx`, `core/realtime/*`,
  `core/auth/{api,mock-backend,types}.ts`,
  `shared/lib/{submit-errors,form-rules}.ts`, `shared/components/fields/*`.
- Next docs read (`node_modules/next/dist/docs/01-app/`):
  `02-guides/server-actions.md` (sequential client dispatch; every action
  is an untrusted POST entry point; cookie mutation re-renders the current
  route), `02-guides/forms.md`, `01-getting-started/07-mutating-data.md`,
  `01-getting-started/10-error-handling.md`,
  `03-api-reference/04-functions/{updateTag,refresh,redirect,generate-static-params,generate-metadata}.md`,
  `03-api-reference/05-config/01-next-config-js/redirects.md`,
  `02-guides/incremental-static-regeneration.md` (still valid: `cacheComponents` off).

---

## R1. What is reused, what is generalised, what is new

| Piece (015) | 016 action |
|---|---|
| `AUCTION_KINDS` | **add** `sealed`: `slug: "sealed"`, `listPath: "/subastas-sobre-cerrado"`, `apiPrefix: "/sealed"`, `filtersPath: "/categories-filter/sealed/"`, `heading: "Subastas a sobre cerrado"`, `timeWording: "end"`, `countdownTitle: "Finaliza en:"`, `card: {showOfferStats: true, heart: "none"}` |
| `fetchAuctionPage`, `fetchFilterOptions`, `fetchAuctionDetail` (kind-aware already) | reuse; **fix** their `mock` branch, which ignores `kind` and always serves online fixtures |
| `fetchTestimonials(kind)` | reuse with the default kind: production's closed page calls `/products/comments/` (map §2.1, no type passed), same cache entry as 015 |
| `AuctionListPage`, `FilterBar`, `AuctionListClient`, `AuctionCard` | reuse unchanged (they already read `listPath`, `heading`, `timeWording`, `showOfferStats`, `heart` from the kind config) |
| `ListError` + `retryAuctionList()` (hard-coded `online` tags) | **generalise**: `retryAuctionList(slug)` validates the slug with `auctionKindBySlug` and expires that kind's tags; `ListError {slug}` binds it |
| `/api/auctions/[slug]/list` | reuse: enabling the `sealed` config makes `sealed` resolve (015 test "anything but `online` → 404" becomes "unknown slug → 404") |
| `AuctionDetailPage` (online-specific right column) | **split**: `AuctionDetailShell` (server; gallery, header, panels, testimonials, promotions, visit tracker, visibility refresh; slots `rightCard`, `statsSlot`, `bookVisitSlot`) used by both `AuctionDetailPage` (online, unchanged output) and the new `SealedDetailPage` |
| `DetailHeader`, `DetailStats` | **generalise**: `bookVisitSlot` (default: WhatsApp link) and `DetailStats` gains `layout: "online" \| "sealed"` (sealed: `{visits} visitas \| {participants} ofertas`, map §6.2) |
| `RightCard`, `CardSummary`, `CountdownPlaceholder`, `Countdown` | reuse; `GuestCard` gains a `countdownTitle` prop (today hard-coded to the online title) |
| `useCountdown` | reuse; for sealed its `started` state means **closed** (≤ 60 s before the closing time, MR5) |
| `postVisit(uid)`, `VisitTracker({uid})` (hard-coded `/products/`, `/api/auctions/online/`) | **generalise** by kind/slug: `postVisit(uid, kind)` → `{apiPrefix}/{uid}/visit/`; `VisitTracker({uid, slug})` → `/api/auctions/{slug}/{uid}/visit` |
| `useViewer`, `viewerQueryKey(uid)` (online) | keep for online; `viewerQueryKey(uid, slug = "online")` gains the slug so the favorite toggle can target the sealed viewer |
| `useFavoriteToggle` / `FavoriteButton` (`target: {kind: "viewer", uid}`) | **generalise**: viewer target carries `slug` (default `online`) |
| `AlertDialog`, `TermsDialog`, `RequirementsDialog`, `LocationMap` | reuse unchanged (015 built the last two for 016) |
| `core/auth` standing, session, `useSession`/`useSessionActions` | reuse |
| `firstErrorMessage`, `ERROR_REQUIRED`, `ERROR_SUBMIT_UNKNOWN` (`shared/lib`) | reuse for the offer form and its rejections |
| `getAuctionSitemapEntries()` (online only) | **generalise** to `getAuctionSitemapEntries(kind)`; `app/sitemap.ts` appends the sealed entries |
| Detail/list metadata (inline in the online pages) | **extract** `auctionListMetadata(kind)` / `auctionDetailMetadata(kind, auction)` into `features/auctions/metadata.ts` (client-safe, `SITE_URL`) and use them from both routes |

**New** (sealed only): sealed kind config and copy, sealed fixtures + a
sealed mock adapter with a process-local store, `sealed-writes.ts`
(server-only), two Server Actions, two Route Handlers
(`viewer`, `schedules`) plus the visit handler for the `sealed` slug,
`useSealedViewer`, `useVisitInfo`, `SealedCard` and its footers, the
offer form, the reservation dialog, the book-visit button, the two
routes and the redirect.

Every generalisation keeps 015's public behaviour and tests green
(defaults preserve the online values); a regression checkpoint runs the
015 unit suite and `e2e/subastas.spec.ts` (spec Assumptions: "Any gap
found in those pieces is fixed in the shared foundation so 015 keeps
passing").

## R2. Rendering and caching

| Route | Strategy |
|---|---|
| `/subastas-sobre-cerrado` | dynamic server render (awaits `searchParams`), Data Cache reads tagged `auctions:sealed:list` / `auctions:sealed:filters` (60 s), exactly 015 R1 |
| `/subastas-sobre-cerrado/[uid]` | ISR: `generateStaticParams() → []`, `revalidate = 60`, detail tagged `auction:sealed:{uid}`; non-UUID or upstream 404 → `redirect("/")`; other failure throws → static 500 page from `app/global-error.tsx` on a first render (015 T073 finding), last good page on a revalidation |
| `/subastas-sobre-cerrado/{uid}/{rest…}` | `next.config.ts` redirect → `/subastas-sobre-cerrado` (307) |
| `app/api/auctions/sealed/[uid]/{viewer,schedules,visit}` | `dynamic = "force-dynamic"`, `private, no-store` (constitution VI: never cache session/standing) |

`[uid]/error.tsx` re-exports 015's detail error UI (dev and client
navigation keep the same behaviour as `/subastas/[uid]`). Nothing
time-relative renders `Date.now()` on the server (countdown placeholder,
badge `renderedAt`), so the ISR HTML stays valid for 60 s.

## R3. Sealed right card: one state, derived

Pure function `sealedCardState(input) → SealedCardState` (data-model §4),
unit-tested exhaustively, so the footer choice (FR-009) never depends on
effect ordering:

| Inputs | State |
|---|---|
| session pending, or authenticated and viewer loading | `loading` (015's mask over the card) |
| guest, viewer `guest`, or viewer error (toast, as 015) | `guest` (countdown while open, "Haz tu pre-oferta" → `/auth/login`) |
| authenticated, offer on record (viewer `hasOffer` or confirmed in this session) | `sent` (open **or** closed) |
| authenticated, closed, no offer | `closed` ("Subasta cerrada") |
| authenticated, open, sanctioned, no offer | `suspended` ("CUENTA SUSPENDIDA" — "Tu cuenta ha sido suspendida hasta el {end}") |
| authenticated, open, not sanctioned (or standing unknown), no offer | `form` |

- "Closed" = `useCountdown(closesAt)` is `started` (≤ 60 s, MR5), at load
  or while watching; `closesAt === null` → never closed (form stays; the
  service decides).
- The winner block (FR-010) is independent of the state: shown to
  logged-in users (`form`/`sent`/`closed`/`suspended`) whenever
  `winnerAlias` is non-empty, even while open (edge case), below the
  footer; never to guests (US2 AS3).
- Standing lookup failure (not 401/403) → the sealed viewer still answers
  `authenticated` with `standing: null`, which counts as "not sanctioned"
  (edge case; production waits forever). A failed Bearer detail read →
  502 → `guest`-like card + toast (015 R8 behaviour).
- An offer confirmed after the flip → `sent` (the local confirmation wins
  over `closed`); an offer in flight when the card closes keeps its
  pending promise and reports the result (edge case).
- The countdown strip (`Finaliza en:`) shows only while open; at the flip
  it disappears (no negative value; `CountdownState.started`). No start
  sound for sealed (production plays none on the closed page).

## R4. Sealed offer form (RHF + Zod + react-imask)

Constitution I mandates React Hook Form + Zod and `react-imask`; all
three are installed (`react-hook-form@7.88`, `zod@4.6`,
`@hookform/resolvers@5.9`, `react-imask@7.6`), as used by
`features/register`.

- Fields: `amount` (number | null) and `comment` (string, optional),
  plus a separate controlled `termsAccepted` checkbox (not part of the
  schema, because an unchecked box must show production's alert rather
  than a field error — US3 AS3).
- Mask: `IMaskInput` with `mask: "{prefix}num"`, `blocks.num = {mask:
  Number, scale: 0, thousandsSeparator: ",", min: 0, signed: false}`,
  prefix `S/. ` (PEN) or `USD ` (else), placeholder `0`,
  `inputMode="numeric"`; the RHF value is the unmasked number (`onAccept`
  → `field.onChange(unmaskedNumber || null)`). Pasted text or separators
  keep digits only (edge case).
- Zod schema `sealedOfferSchema`: `amount: z.number().int().positive()`
  (message `ERROR_REQUIRED` = "(*) Campo requerido." for empty/0,
  production has only `required`), `comment: z.string().trim().max(1000)`
  (see R12 open question). Same schema re-validated inside the Server
  Action (the action is an untrusted entry point, server-actions.md
  §Security).
- "(*) Campo requerido." shows once the field was touched (`mode:
  "onTouched"`); "Enviar oferta" is `disabled` while the form is invalid
  or `request !== "idle"` (FR-011).
- Ownership: `useSealedOffer` lives in `SealedCard` (always mounted on
  the detail) and is passed to the form, like 015's `OnlineCard` owns the
  channel; the form can unmount at the 60 s flip without losing an offer
  in flight.
- Submit flow (FR-012, data-model §5 machine):
  1. terms unchecked → `AlertDialog` "Antes de realizar una preoferta
     debes aceptar los términos y condiciones." (verbatim), nothing sent;
  2. terms checked + valid → **confirmation** `AlertDialog` (title
     `Confirmar oferta`, body `¿Deseas enviar tu oferta de {formatPrice(amount, currency)}?`,
     `Aceptar`/`Cancelar`; not production copy — clarified deviation);
     cancel keeps the values;
  3. accept → `request = "sending"`: form fieldset `disabled`, button shows
     a spinner + `aria-busy`; one Server Action call.
- Exactly-once (SC-004): a ref guard set synchronously on accept (two
  presses in one tick send one call), the disabled fieldset, and Next's
  sequential client dispatch of Server Actions (server-actions.md). The
  mock backend additionally rejects a second offer for the same
  token+auction with a validation message, as a server-side backstop.
- Results: `ok` → set the sealed viewer query data `hasOffer = true`
  (card becomes `sent`; no refetch race) and invalidate the viewer;
  `rejected` → `AlertDialog` with the service's first message
  (`firstErrorMessage`), values kept; `failed` → `AlertDialog` "Error al
  procesar datos" (`ERROR_SUBMIT_UNKNOWN`), values kept;
  `unauthenticated` → `useSessionActions().reset()` → the card falls back
  to `guest`, nothing recorded (US3 AS9). Native `alert()` is never used
  (FR-024).

## R5. Sealed offer Server Action

`submitSealedOffer(uid, input)` in `features/auctions/actions.ts`
(`"use server"`; loads `sealed-writes.ts` with a dynamic `import()` like
the favorite actions, so the browser-safe barrel never statically reaches
`server-only`):

- Validates `uid` with `AUCTION_UID_PATTERN` and `input` with
  `sealedOfferSchema` → `{ok: false, reason: "failed"}` before any
  upstream call when invalid.
- `live` (`AUCTIONS_API_MODE=live`, honoured only with
  `AUTH_API_MODE=live`): `POST /sealed/{uid}/envelope/` `{amount,
  comment}` with Bearer, `AbortSignal.timeout(8000)`. Default and `mock`:
  sealed mock adapter (contracts/api.md §6).
- 2xx → `{ok: true}`; 400 → `{ok: false, reason: "rejected", message}`
  (`firstErrorMessage(body)`, falling back to `failed` when the body has
  no message); 401/403 → `clearSession()` + `unauthenticated`; anything
  else/timeout → `failed`.
- No `updateTag`/`refresh`: the public ISR detail does not change with a
  private offer (participants refresh on the next revalidation); a
  `clearSession()` re-renders the route by itself (cookie mutation,
  server-actions.md), which is the desired guest fallback.

## R6. Visit reservation

- **Slots** (FR-015, FR-016): client `useVisitInfo(uid, enabled)` —
  TanStack `useQuery` key `["auctions", "sealed", uid, "schedules"]`,
  enabled only while the dialog is open, `staleTime: 0`, `gcTime: 0`,
  `retry: false` (every open reloads, as production's `init()`), fetching
  `GET /api/auctions/sealed/[uid]/schedules` (Route Handler, session,
  `no-store`). Upstream: `GET /sealed/{uid}/available-schedules/` with
  Bearer, **L** only; default/`mock` → mock adapter. The handler maps the
  body with `mapVisitInfo` (tolerant, data-model §6) so the browser never
  sees raw keys.
- **Guest** press → `AlertDialog` "Para ver los horarios disponibles debes
  iniciar sesión o crear una cuenta." with only "Aceptar" (US4 AS1); no
  request.
- **Dialog** "AGENDA PARA LAS VISITAS" (`components/ui/dialog.tsx`, close
  X; full width below 992px, 500px from 992px — production's `isDesktop`
  breakpoint): loading spinner → list | "NO HAY DATOS PARA MOSTRAR" |
  error state "No pudimos cargar los horarios." + "Reintentar"
  (`refetch()`; FR-018, not production copy — production shows nothing).
- **Formats** (Lima time, FR-016): `Fecha: dd/MM/yyyy`, `Desde: h:mm a -
  h:mm a` (Angular `h:mm a` → `2:00 PM`; `AM`/`PM` upper case like
  015's `formatDetailDate`). New pure helpers in `lib/lima-time.ts`:
  `formatSlotDate(epochMs)` and `formatSlotTime(epochMs)`, tested under
  the three TZ projects.
- **Visibility rule**: hide slots with `!bookedByMe && remaining === 0`;
  booked slots show the "Agendado" badge; others a selectable marker
  (radio-like button, accessible name "Seleccionar horario {date}
  {from}").
- **Select unbooked** → confirmation `AlertDialog` "¿Estás seguro de
  registrar en este horario?" (`Aceptar`/`Cancelar`) → `reserveVisit`
  Server Action. **Select booked** → thank-you view directly (US4 AS6).
- **Reservation endpoint** (clarified 2026-09-24): production parity —
  `POST /products/{uid}/visit-reservation/ {schedule: id}` although the
  slots come from `/sealed/…` (map §6.4, MR3); the "closed" flag omission
  is recorded as a backend question, not fixed.
- **Results**: `ok` → thank-you view; `rejected` → `AlertDialog` with the
  first message; `failed` → "Error al procesar los datos."; both then
  `refetch()` the slots (FR-018). `unauthenticated` → close the dialog,
  reset the session.
- **Thank-you view**: "Regresar" (back to the list, reloads), "VISITA
  RESERVADA", "Tu visita ha sido reservada con éxito. Hemos enviado a tu
  correo toda la información de la visita.", `LocationMap` of `mapUrl`
  (omitted when null — edge case), `Dirección:`, `Fecha y hora:`
  (`dd/MM/yyyy h:mm a - h:mm a`), `Referencia:`, `Contacto:`,
  `Teléfono:` (each kept with an empty value, as production).
- **Requirements**: link "(*) Requisitos para el ingreso a la subasta."
  opens `RequirementsDialog` ("REQUERIMIENTOS") with the loaded
  requirement names (FR-019); hidden until the slots loaded.
- **Closed while in flight**: the request is not cancelled server-side;
  on close the schedules query becomes disabled (its in-flight fetch is
  cancelled by TanStack through the query `signal`) and the reservation
  hook keeps an `openRef` that its `onSettled` checks, so no alert, toast
  or view change happens after closing; the next open reloads (edge case).

## R7. Per-user data on the ISR detail (sealed viewer)

`GET /api/auctions/sealed/[uid]/viewer` (Route Handler, `force-dynamic`):
no session → `{status: "guest"}`; session → in parallel the detail with
Bearer (`GET /sealed/{uid}/`, **L** only, reading `liked`, `warranty`)
and `fetchAccountStanding(token)` (per `AUTH_API_MODE`). Answer
`{status: "authenticated", favoriteId, hasOffer, standing: AccountStanding
| null}`:
- 401/403 on either → `clearSession()` + guest;
- standing failure (other) → `standing: null` (card still renders, R3);
- Bearer detail failure → 502 `{error: "upstream"}` (guest-like + toast).

`useSealedViewer(uid)` mirrors `useViewer` (enabled only when the header
session is authenticated, `retry: false`, guest answer → session reset,
error → toast `AUCTION_COPY.viewerError`), key `["auctions", "sealed",
uid, "viewer"]`. It is a separate hook (different response shape) rather
than a union inside `useViewer`, so the online viewer keeps its exact
validation.

## R8. Favorites on the sealed detail

Reuse `FavoriteButton` + `useFavoriteToggle` + `addFavorite`/`removeFavorite`
unchanged on the server side (`POST /favorites/ {auction: id}` is the same
endpoint for every kind, map §2.1). Only the client target gains the slug
(`{kind: "viewer", uid, slug: "sealed"}`) so the optimistic update writes
the sealed viewer cache. Shown next to the name for every logged-in state
(`form`, `sent`, `closed`, `suspended`) — production's single logged-in
template (map §6.2); guests and sealed cards have no heart (FR-020).

## R9. SEO

- `/subastas-sobre-cerrado`: static `metadata` from
  `auctionListMetadata("sealed")` — title "Subastas a sobre cerrado | Pasa
  La Posta", description "Subasta sobres cerrados en Perú de carros,
  camiones, chatarra, maquinaria pesada, etc." (map §1, verbatim),
  canonical `${SITE_URL}/subastas-sobre-cerrado` (never with params), OG
  `website`, `siteName`, `locale: "es_PE"`. **No JSON-LD** (FR-003).
- `/subastas-sobre-cerrado/[uid]`: `generateMetadata` via
  `auctionDetailMetadata("sealed", auction)` — title "{name} | Subasta
  Online - Sobre cerrado", description "{name}. Subastado por {company}."
  (company sentence omitted when missing, as 015), canonical, OG image
  from `mainImage` (local paths made absolute). Same `cache()`d read as
  the page.
- Sitemap: `getAuctionSitemapEntries("sealed")` → the list (`daily`, 0.8)
  plus one entry per current sealed auction (`daily`, 0.6); failure keeps
  only the list entry. Production has none today (MR10), so the live
  sitemap lists only `/subastas-sobre-cerrado`.

## R10. Mock mode for sealed (FR-022)

- `mock` public reads become **kind-aware**: `mockAuctionList(kind, …)`,
  `mockFilterOptions(kind)`, `mockAuctionDetail(kind, uid)` dispatch to
  the online fixtures (unchanged) or the new sealed fixtures.
- Sealed fixtures (`mocks/sealed-fixtures.ts`): 14 sealed list items
  (page size 12 → 2 pages), fixed Lima closing times in 2030 (past ones in
  2020 for closed states), PEN + USD, both date spellings, null nested
  fields; sealed filter options use `pricing {min: 1000, max: 30000}` so
  the slider is exercised. Production's empty shape (`{min: 0, max: null}`,
  map §2.4) is covered by unit tests, by a mock trigger (`?date=1999-01-01`
  → empty list) and by default-mode parity against production's empty
  list.
- Special uids (hex only, `…-4000-9000-…` so they never collide with the
  online `…-4000-8000-…` fixtures) are listed in data-model §9.
- Sealed writes and Bearer reads (default **and** `mock` modes, like 015):
  viewer detail, envelope, schedules, reservation, visit. The mock keeps a
  **process-local store** (`globalThis`-anchored `Map`) of offers and
  reservations keyed by `{token}:{uid}`, so "OFERTA ENVIADA" / "Agendado"
  persist across reloads within one `next start` process (US3/US4
  Independent Tests); the store is empty after a restart and never touches
  the network.
- Test isolation: `core/auth/mock-backend.ts` gains per-user mock tokens:
  identifiers `postor-<suffix>@pasalaposta.test` (suffix `[a-z0-9]{1,16}`)
  → token `mock-token-u-<suffix>`, which `mockBalance` treats like
  `mock-token` (1234.5, not sanctioned). Each stateful E2E test logs in
  with its own suffix, so parallel runs and `--repeat-each` never share
  store entries. Every existing identifier keeps its token.

## R11. Visual parity method (SC-001)

Production has no sealed auction (MR10), so:
1. **List** (populated and empty): `:3100` in default mode vs production
   `/subastas-sobre-cerrado` (empty today: heading, intro, "No hay
   resultados", disabled slider with `USD 0.00`) at 1440/1024/768/375,
   GET only, every non-GET answered locally; the populated grid is
   compared against production's `/subastas` card geometry (same
   component, 015 T075).
2. **Detail, right card states and reservation dialog**: production's own
   Angular bundle rendered with **routed fixtures** — Playwright
   `page.route` answers `GET https://api.pasalaposta.com/api/sealed/{uid}/`
   (and `/available-schedules/`, `/billing/balance/`) locally with the
   sealed fixture JSON, every non-GET is fulfilled locally with `{}`
   (never sent; the awaited visit POST therefore resolves), logged-in
   variants through 014's client-side fake session. Measured with
   `getBoundingClientRect` ≤ 4 px vs `:3100` in `mock` mode with the same
   fixture, for guest / form / sent / closed / suspended / winner and the
   dialog (list, empty, thank-you).
No request with a method other than GET reaches production in any step.
The `suspended` footer (production renders nothing) and the offer
confirmation dialog (new) have no legacy counterpart; they are checked
against the legacy card box and `AlertDialog` geometry only and recorded
as new-layout items, not parity deltas.

## R12. Open questions (do not block planning)

1. **Comment length**: production sends the textarea unbounded; the plan
   caps it at 1000 characters in the Zod schema (UI `maxLength` too) to
   bound the Server Action input. Confirm the backend limit on QA.
2. **Confirmation dialog copy** (`Confirmar oferta` / `¿Deseas enviar tu
   oferta de {amount}?`): new, not production copy; business to confirm.
3. **Reservation endpoint** (`/products/…/visit-reservation/` vs
   `/sealed/…`): kept as production, raise with the backend (MR3).
4. **Envelope / reservation / schedules payloads** (MR2, map §6.4): shapes
   inferred from code; verified manually on QA with a test account
   (quickstart §6), never production.
5. **Guarantee currency** for PEN auctions: printed `USD` as production
   (spec Assumptions).
