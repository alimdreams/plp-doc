# Research: Sealed-envelope opening page

No `NEEDS CLARIFICATION` remained after the 2026-11-11 clarifications (Angular parity; live capture is an
owner-gated deferred task). These decisions pin the design. "map §n" = `specs/_source-maps/sealed-envelope-opening.md`.

## R1 — Token gate in the page (Server Component)

- **Decision**: `app/(standalone)/sobre-cerrado/page.tsx` awaits `searchParams`; when `token` is missing,
  empty or an array whose first value is empty → `redirect("/")`; otherwise renders `<SealedEnvelopeView
  token={token} />`. A repeated `token` uses the first value (Angular's `queryParams.token` reads the last
  value; the backend rejects anything wrong anyway — not observable for valid links).
- **Rationale**: Next 16.3.6 `page.md`: `searchParams` is a Promise; `redirect.md`: outside a streaming
  context it answers 307. `(standalone)` has no `loading.tsx` / `layout.tsx` of its own, so no streaming
  boundary turns it into a meta-refresh. Server-side redirect means no form flash (Angular navigated after
  boot).
- **Alternatives considered**: client `router.replace("/")` — rejected (flash, needs JS); `proxy.ts` —
  rejected (Principle VI scopes the proxy to auth/wizard routes).

## R2 — `/sobre-cerrado/{anything}` → `/sobre-cerrado` keeping the query

- **Decision**: catch-all `app/(standalone)/sobre-cerrado/[...rest]/page.tsx` that rebuilds the query
  string from `searchParams` and calls `redirect(\`/sobre-cerrado${qs}\`)` (307). The token gate of R1 then
  applies.
- **Rationale**: Angular's child `'**'` → `''` (map §1). The site's other wildcard rules live in
  `next.config.ts`, but that file and its test are being changed in parallel by 035; a route file keeps 034
  isolated with the same observable result (307, query kept). Can be folded into `next.config.ts` later
  without behaviour change.
- **Alternatives considered**: `next.config.ts` rule `{ source: "/sobre-cerrado/:rest+", destination:
  "/sobre-cerrado", permanent: false }` — equivalent, deferred to avoid the shared file.

## R3 — Server Action, not a Route Handler

- **Decision**: `features/sealed-envelope/actions.ts` (`"use server"`) exports `openSealedEnvelopes(token:
  string, input: OpenFormValues): Promise<OpenResult>`.
- **Rationale**: same shape as complaints-book/register/want-to-sell submits (browser never calls the API;
  re-validation on the server because a Server Action is a public POST). No caching, no session.
- **Alternatives considered**: `app/api/sealed/[token]/open/route.ts` + TanStack mutation — rejected, more
  surface for a one-shot form; the existing forms use Server Actions.

## R4 — Request to the backend

- **Decision**: `httpClient.post(\`/sealed/${encodeURIComponent(token)}/open/\`, { email, pin, recaptcha },
  { cache: "no-store" })`; values exactly as typed (SE5 kept, no trim); no `Authorization` header (FR-003);
  token re-validated as a non-empty string ≤ 512 chars without `/` (encoding guarantees one path segment).
  Nothing logs the input (FR-015); failures log only the status.
- **Alternatives considered**: forwarding the session Bearer like Angular's interceptor — rejected, FR-003
  says the session is irrelevant and the edge case treats a rejected session as a plain failure.

## R5 — Failure mapping (DV1)

- **Decision**: status 400 → `firstErrorMessage(body)` (`shared/lib/submit-errors.ts`, already returns the
  whole `detail` string, fixing SE2) → `{ ok: false, kind: "validation", message }`; any other status,
  network/parse failure, unreadable 400 or a 2xx whose body is not an object → `{ ok: false, kind: "unknown" }`
  → toast `ERROR_SUBMIT_UNKNOWN` ("Error al procesar datos").
- **Rationale**: identical mapping to `features/complaints-book/actions.ts` `toFailure`.

## R6 — Form (RHF + Zod), validation parity

- **Decision**: `openFormSchema`: `email` `z.string().min(1).regex(EMAIL_PATTERN)` (no trim, as typed),
  `pin` `z.string().min(1)` (any characters), `recaptcha` `z.string().min(1, ERROR_REQUIRED)`. RHF
  `mode: "onTouched"`; email/PIN show only the red outline (`OutlinedInput invalid` without `error`);
  `RecaptchaError` shows "(\*) Campo requerido." once the reCAPTCHA was touched (expired or reset).
  Button `disabled={!formState.isValid || busy}` (RHF `isValid` with the resolver).
- **Rationale**: map §4.1–§4.2; Angular disables the button while invalid instead of showing messages.
- **Alternatives considered**: trimming — rejected (SE5 kept by spec).

## R7 — View state, in-flight guard, 1 s pause, "Regresar"

- **Decision**: hook `useOpenEnvelopes(token)` returns `{ view, submit, back }` where `view` is
  `{ step: "form" } | { step: "sending" } | { step: "result"; lot: OpenedLot }` plus a `formKey` counter. A
  ref set synchronously blocks a second submit (button/Enter). On success it waits `SUCCESS_DELAY_MS =
  1000` (overlay stays) then shows the result; failures are not delayed (map §7). `back()` increments
  `formKey`, so the form remounts empty with a new reCAPTCHA widget (SE6 kept). On failure: toast, typed
  values kept, `recaptchaRef.reset()` (DV2).
- **Rationale**: one place for the state union (Principle IV); `formKey` remount mirrors Angular's new form
  instance.
- **Alternatives considered**: TanStack `useMutation` — unnecessary for a single Server Action; the
  complaints-book form uses `useTransition` + ref, same idea.

## R8 — Formatting (FR-010)

- **Decision**: `lib/format.ts`:
  - `formatMoney(currency, amount)` → `"{currency} {n}"` with `Intl.NumberFormat("es-PE",
    { maximumFractionDigits: 3 })` (Angular `number` pipe, es-PE); `currency` is the raw backend code; a
    missing currency or non-finite amount renders that part empty (never "undefined"/"NaN"); numeric
    strings are accepted (DRF decimals).
  - `formatOfferDate(value)` → `dd/MM/yyyy`, `formatOfferTime(value)` → `HH:mm:ss` + ` a. m.` / ` p. m.`
    (SE3 kept), both in America/Lima. Input: naive `YYYY-MM-DD[ T]HH:mm[:ss[.ffffff]]` read as Lima time
    via `parseLimaDateTime` (`@features/auctions`), or ISO with `Z`/offset via `Date.parse`; anything else
    → empty string.
- **Rationale**: 016 MR7 (Lima whatever the visitor zone); `formatPrice` in auctions maps `PEN`→`S/.`,
  which this template does not do (it prints `item.currency` raw), so it is not reused.
- **Tests**: run under the existing `tz-*` Vitest projects (Lima, Tokyo, New York).

## R9 — Carousel

- **Decision**: `LotCarousel` with `swiper/react`: `modules=[Navigation, A11y]`, `slidesPerView 1`,
  `spaceBetween 26`, `speed 800`, `loop` when ≥ 2 images, external yellow 32 px buttons (48×48 hit area)
  named "Imagen anterior" / "Imagen siguiente" (DV6); images `next/image` `unoptimized`, `alt=""`
  (decorative, DV6), full width. Renders nothing for zero images (FR-013). Initialised on mount (DV3).
- **Rationale**: Swiper is the project's carousel (015 gallery); same config as `closedEnvelopSwiperConfig`
  (map §6).

## R10 — Layout and header

- **Decision**: `SealedEnvelopeView` draws a `relative` section with an absolute 383 px `bg-primary` band
  (`z-[1]`), `StandaloneHeader socials={<SocialNetworks />}` (passed from the page, since `shared/`/features
  boundary) and the card at `z-[101]`. Card and result sizes follow map §4.3 / §5 (contracts/ui.md §4).
  Back control is a `<button>` with accessible name "Regresar" at every width; the label is visually hidden
  below 992 px (DV6).
- **Rationale**: reuse of the 005/013 standalone header; parity classes measured by the 031 harness.

## R11 — Empty offers (DV4)

- **Decision**: zero offers → `<p>` "No hay resultados" (the project's existing empty-list copy, e.g.
  `features/my-auctions/constants.ts`) under "Resultado de ofertas recibidas".

## R12 — Tests and live capture

- **Decision**: unit (schemas, mapper, format, hook, components), Server Action against `startLocalApi`
  (200 success, 400 field map, 400 `detail`, 500, network, invalid token), route tests (redirect / render),
  Playwright `e2e/sobre-cerrado.spec.ts` (no token → `/`, extra segment → `/sobre-cerrado?token=…`, form
  shows, button disabled until valid, using the 031 `recaptcha-stub`), opt-in `e2e/sobre-cerrado-live.spec.ts`
  skipped unless `E2E_SEALED_ENVELOPE_TOKEN`, `E2E_SEALED_ENVELOPE_EMAIL`, `E2E_SEALED_ENVELOPE_PIN` are set
  (owner-gated, deferred; confirms SQ2 shape and one wrong-PIN 400).
- **Rationale**: Principle VII; same opt-in pattern as `e2e/profile-required-live.spec.ts`.
