# Data Model: Multiple auctions — company terms and conditions

Extends `features/auctions/types.ts`. Raw (`Raw*`) types mirror the service
and are parsed defensively (`isRecord`, `toText`, `toNumber` in
`mappers.ts`); nothing here throws on a missing field. Source map: §4, §7.

## 1. Company terms (new) — `CompanyTerms`

Result of `GET /company/{id}/` (public).

| Field | Type | Source (raw) | Rule |
| ----- | ---- | ------------ | ---- |
| `name` | `string \| null` | `name` | plain text |
| `slug` | `string \| null` | `slug` | — |
| `logoUrl` | `string \| null` | `logo` | https URL or `null` |
| `description` | `string \| null` | `description` | **plain text**, never HTML |
| `termsHtml` | `string` | `terms` | sanitised with `sanitizeDocumentHtml`; `""` when absent |
| `termsTitle` | `string \| null` | `terms_title` | empty string → `null` |
| `termsPdfUrl` | `string \| null` | `terms_pdf` | an `https:` URL as returned by the backend, or (fixtures only) a same-origin path starting with `/`; anything else, empty or absent → `null` |

Derived (pure, in `lib/terms.ts`):

- `visibleText(html)` — strip tags, `&nbsp;`/`&#160;` → space, trim.
- `hasTerms(terms)` — `termsPdfUrl !== null || visibleText(termsHtml) !== ""`.
- `dialogTitle(terms)` — `termsTitle ?? "Términos y condiciones"`.
- `buttonLabel(terms)` — `termsTitle ?? "Ver términos y condiciones"`.

Note: the API's company object has **no `id`** (verified); the id is the
request parameter.

`RawCompanyTerms` = all of the above as `unknown`-tolerant optionals.

## 2. Changes to existing types

| Type | Change |
| ---- | ------ |
| `RawFilterOptions.companies[]` | + `logo?`, `description?` (already in the payload — verified) |
| `FilterOptions.companies[]` | + `logoUrl: string \| null`, `description: string \| null` |
| `AuctionCompany` | + `id: number \| null`, `termsPdfUrl: string \| null` (from `company.id`, `company.terms_pdf` of the detail) |
| `RawAuctionDetail.company` | + `id?`, `terms_pdf?` |
| `AuctionKindConfig` (`kinds.ts`) | + `companyHeader?: boolean` (true only for `multiple`) |
| `AUCTION_COPY` / new `TERMS_COPY` | copy of map §4–§5 (see contracts/pages.md §3) |

`AuctionDetail.termsHtml` (the auction's `purchase_condition`, already
sanitised) is the **fallback** terms text (FR-007). The detail's top-level
`terms_pdf` key (map §7) is ignored, as Angular does.

## 3. Entry check (new) — `MultipleEntryCheck`

Server → browser (Route Handler body), never carries the token.

```ts
type MultipleEntryCheck =
  | { status: "ok"; hasBalance: boolean }   // missing/non-boolean upstream → false (MT3)
  | { status: "guest" };                    // no session or 401/403 (session cleared)
```

Upstream raw: `{ allowed?: boolean; terms_enabled?: boolean; has_balance?:
boolean }`. Only `has_balance === true` yields `hasBalance: true`; `allowed`
and `terms_enabled` are parsed but ignored (MT4). Failure → HTTP 502 (client
shows the generic validation message, FR-005).

## 4. Terms acceptance record (new) — client storage

| Aspect | Value |
| ------ | ----- |
| Store | `window.localStorage` (browser, not account — decided, Q1/A) |
| Key | `pasalaposta-storage.multiple.{companySlug}` (Angular's `NgxWebstorage` prefix + separator + `multiple.{slug}`) |
| Value | JSON string of the Lima date: `"2026-10-12"` |
| Valid when | stored date equals today's Lima date (`Intl`, `America/Lima`) — through Lima midnight |
| Read | tolerant: JSON string or bare `YYYY-MM-DD`; anything else / exception → not accepted |
| Write | on "accepted" only; exception → ignored (visitor still enters this time, FR-012) |
| Contains | a date only — no user id, token or PII |

API (`lib/terms-acceptance.ts`): `hasAcceptedToday(slug, now?)`,
`recordAcceptance(slug, now?)`, `limaDate(now)`.
Format is the **contract with the future room module** and with Angular's
guard until cutover (map §6.1).

## 5. UI state

### 5.1 `useParticipation` state machine

```
idle ──press (session)──▶ checking ──ok+balance, accepted today──▶ entering ──▶ (navigated; lock stays)
                              │ ──ok+balance, not accepted──▶ terms (dialog open; busy ends)
                              │ ──no balance/missing──▶ blocked:balance (alert) ──close──▶ idle
                              │ ──terms unavailable──▶ blocked:unavailable (alert) ──close──▶ idle
                              │ ──guest (session lost)──▶ login redirect (session reset)
                              └ ──error──▶ blocked:error (alert) ──close──▶ idle
terms ──accept──▶ record + entering ; terms ──"X"──▶ idle (nothing recorded)
```

`busy = checking || entering` drives `aria-busy`, the spinner and the
`pointer-events: none`. A ref lock rejects presses while `checking`/
`entering`; it is released at `terms`, `blocked:*` close and `idle`.

### 5.2 `CompanyTermsDialog`

| Prop | Meaning |
| ---- | ------- |
| `mode` | `"read"` or `"accept"` |
| `title` | `dialogTitle(terms)` |
| `termsHtml`, `pdfUrl` | document (PDF preferred) |
| `onResolve(accepted)` | accept mode only; `true` only after checkbox + "Aceptar" |

Internal: `pdfState: loading \| ready \| failed`, `reachedEnd: boolean`,
`checked: boolean`. `canTick = reachedEnd`; `canAccept = checked`
(`checked` resets to `false` if `reachedEnd` is false). Document shown =
PDF unless `failed`; if `failed` and `visibleText(termsHtml) !== ""` →
text; else the failure message (owner decision, replaces MT1's empty area). `reachedEnd` is re-evaluated: after
the document is ready, on scroll, and on fallback.

### 5.3 `CompanyHeader`

Inputs: `companyId`, `initial: FilterCompany \| null`, `children`
(default heading). State: `termsPending`, `logoFailed`. Data: `useCompanyTerms
(companyId)` → `{ data, isPending, isError }`. Rules: map §2.2; label =
`buttonLabel`; button shown if `isPending || hasTerms(data)`;
`termsPending` + arrival → open `read` dialog; error while pending → clear
`termsPending` (MT2).

## 6. Fixtures (mock mode) — `multiple-fixtures.ts`

Existing companies 62 (`pasa-la-posta`) and 63 (`mapfre-seguros`) keep
their auctions; their **terms** are defined here:

| Company id / slug | Logo / description | Terms text | `terms_title` | `terms_pdf` | Used for |
| ----------------- | ------------------ | ---------- | ------------- | ----------- | -------- |
| 62 `pasa-la-posta` | yes / yes | rich text (long, forces scrolling) | — | — | text-only flow, header with text terms |
| 63 `mapfre-seguros` | yes / yes | rich text | `BASES ADMINISTRATIVAS` | `/mock/terms/bases-administrativas.pdf` (6 pages) | PDF flow, titled button |
| 64 `sin-terminos` | **no logo** / no description | `""` | — | — | header without terms button; "Advertencia" via detail with empty `purchase_condition` |
| 65 `pdf-roto` | yes / yes | rich text | `PDF ROTO` | `/mock/terms/no-existe.pdf` (404) | PDF fails → text fallback |
| 66 `pdf-roto-sin-texto` | yes / yes | `""` | — | `/mock/terms/no-existe.pdf` | failure message, only "X" (MT1 variant) |
| 67 `terminos-cortos` | yes / yes | one short paragraph | — | — | no scroll needed → checkbox enabled at once |
| 71 `terminos-lentos` | yes / yes | rich text | — | — | read delayed 800 ms: pending state |
| 9001 `company-500` | in filter options only | company read answers 500 | — | — | filter-data fallback, pending → error |

Entry check by **company slug** (`mockMultipleAllowed`):

| Slug | Answer |
| ---- | ------ |
| any other | `{ allowed: true, has_balance: true }` |
| `sin-saldo` (company 68) | `has_balance: false` |
| `saldo-desconocido` (company 69) | `{ allowed: true }` (field missing) |
| `entrada-falla` (company 70) | HTTP 500 |

Companies 60 (`pacifico-seguros`) and 61 (`rimac-seguros`) behave like 62
(text terms, no title, no PDF). Reserved started auctions (uid prefix
`00000000-0000-4000-a000-0000000000`): `c1` → company 62, `c2` → 63 (PDF),
`c3` → 64 (no terms), `c4` → 65 (broken PDF + text), `c5` → 66 (broken PDF,
no text), `c6` → 67 (short terms), `c7` → 68 (no balance), `c8` → 69
(balance unknown), `c9` → 70 (entry check fails). `c3` has an empty
`purchase_condition`; `c4` keeps a text `purchase_condition` as the
fallback source (FR-007).

Each reserved company has at least one started auction fixture in
`MULTIPLE_SPECIAL_AUCTIONS` (start already past) so the button is visible
without clock manipulation. The detail fixtures also carry the company
`id` and `terms_pdf` (mapper reads them). Filter options of the multiple
kind list all seven companies with `logo`/`description`. Company reads for
unknown ids → 404 (header falls back to the filter data / default
heading). Company 71 (`terminos-lentos`, PDF-less text terms) answers its
company read after a deterministic 800 ms delay (mock mode only) to support
the pending-state e2e; it needs no auction fixture.

## 7. Validation rules summary

- Company id from the URL: positive integer (`parseListQuery` already
  enforces it); `/api/auctions/company/[id]` rejects non-numeric ids (404).
- Entry-check slug: `/^[a-z0-9][a-z0-9-]{0,99}$/`; otherwise 404 with no
  upstream call.
- PDF `src`: fetched as given (https URL from the backend, or a relative
  `/mock/…` fixture); no allow-list (R1). Failures, including CORS, map to
  `pdfState: "failed"`.
- Terms HTML is rendered only after server-side sanitisation; description
  and names are text nodes.
