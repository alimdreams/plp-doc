# Research: Mi perfil

Format: Decision / Rationale / Alternatives.

## R1. Route and shell
- **Decision**: new route group `app/(admin)/` with its own `layout.tsx` mounting `SiteHeader`, `SiteFooter`, `WhatsappWidget` (same as `(public)`), page at `app/(admin)/admin/perfil/page.tsx`.
- **Rationale**: the legacy admin shell is the public shell (map §1); a group keeps a home for the other admin pages and keeps `(public)` static. The page is dynamic (reads cookies).
- **Alternatives**: put the page under `(public)` (mixes private and static pages, easy to forget the guard); a `/admin/layout.tsx` outside a group (equivalent, but the group is the repo's convention).

## R2. Guard
- **Decision**: two layers. `proxy.ts` matcher extended with `/admin/:path*`: no `plp_session` cookie → redirect to `/auth/login?returnUrl=<pathname+search>` (optimistic, Next docs "Optimistic checks with Proxy"). The page re-reads the session (`readSession`) and validates the token by calling the profile API; 401/403 → redirect to `/api/auth/expired?returnUrl=…`.
- **Rationale**: constitution V/VI; layouts do not re-run on navigation so the check lives in the page, not the layout (Next auth guide "Layouts and auth checks"). Cookies cannot be deleted while rendering, hence the Route Handler.
- **Alternatives**: check in layout (rejected by the docs); delete cookie inside the page (not allowed in render); redirect straight to `/auth/login` with a stale cookie (the guest-only proxy would bounce it to `/`).

## R3. `returnUrl`
- **Decision**: `safeReturnUrl(value)` accepts a string starting with a single `/`, not `//`, not `/\`, no ASCII control characters or whitespace before the path, length ≤ 2048, not `/auth` or `/auth/*`; `resolveLoginTarget(search, previous)` = safe `returnUrl` else `resolveReturnUrl(previous)`. The login form reads `window.location.search` inside the submit handler, so the login page stays static (no `useSearchParams` Suspense bail-out).
- **Rationale**: open-redirect safety; static login page retained; amends 014 R6 (which ignored the query "as Angular") only for validated paths.
- **Alternatives**: `useSearchParams` (forces client rendering or Suspense); server-side redirect after login (the Server Action has no navigation contract today).

## R4. Data flow
- **Decision**: page (server) runs `Promise.all([fetchProfile(token), fetchOccupations() (from @features/register), fetchAvatars()])`. Profile: `cache: "no-store"` with Bearer. Occupations and avatars: public, ISR 1 h with tags in live mode; the mock's copies otherwise. Result union: `unauthorized | error | success`. Errors show `ProfileError` with a retry (`router.refresh()`).
- **Rationale**: no client waterfall; constitution IV; the occupation catalog is needed to resolve the stored occupation so its failure is an error state (clarify Q2).
- **Alternatives**: client fetch with TanStack Query (needs a Route Handler and a loading state for data that is required to paint); lazy avatars on dialog open (clarify Q3).

> **Changed 2026-11-25** (owner): the avatars are no longer prefetched with the page; the dialog requests them when it opens (see Change log of `spec.md`).

## R5. Writes
- **Decision**: three Server Actions in `features/profile/actions.ts`, each re-validating with the same Zod schema (rebuilt with the cached occupation ids), reading the token from the cookie, calling `POST /profile/info/` or `/profile/user/`, mapping `400 → first message`, `401/403 → clear session + {kind:"unauthenticated"}`, else generic. `selectAvatar` validates the id against the cached avatar list, posts `{avatar: id}`, then rewrites the session cookie with the new `avatarUrl` (`saveSession`) and returns the URL.
- **Rationale**: a Server Action is a public POST endpoint; token never leaves the server; header avatar consistency.
- **Alternatives**: Route Handlers + fetch from client (more surface, no benefit).

## R6. Personal form model
- **Decision**: RHF form with one Zod `superRefine` schema factory `createPersonalSchema({ otherOccupationIds, isCompany })`; fields in camelCase, payload in the legacy snake_case. Validation mode `onTouched`; submit disabled while `!isValid || pending`. Phone and RUC sanitised to digits on input (a shared helper), no length rule. Birth date uses the promoted `parseBirthDate` (strict `DD/MM/YYYY`), no age rule. Occupation resolution ported as the pure `resolveOccupation(raw, rawOther, occupations)`.
- **Rationale**: parity with the legacy (spec FR-009) and reuse of register's rules.
- **Alternatives**: reuse register's schema (it enforces age/9-digit phone/11-digit RUC, which the legacy profile does not).

## R7. Tabs
- **Decision**: client `ProfileWorkspace` derives the active tab from `location.hash` with `useSyncExternalStore` (`hashchange`), clicking sets `location.hash` (history entry, back button works). Server render defaults to the first tab (fragments are not sent to the server); a `#contrasenia` visit hydrates to the second tab.
- **Rationale**: parity with the legacy fragments; no router state.
- **Alternatives**: query param (breaks parity and deep links from old emails).

## R8. Header avatar
- **Decision**: `useSessionActions().setAvatar(url)` maps the cached session view; the action also rewrites the cookie so a reload agrees.
- **Alternatives**: `resetQueries` (flashes the skeleton and re-fetches the balance).

## R9. Mock backend
- **Decision**: `PROFILE_API_MODE` (`mode.ts`): `live` only if `AUTH_API_MODE=live`, otherwise mock (one-time warning like `AUCTIONS_API_MODE`). In-memory `Map<token, ProfileState>`; fixtures: natural person (default token), company (`mock-token-company`, occupation "Otro" with free text), per-user tokens `mock-token-u-<suffix>` get their own state copy. Reserved failures per clarifications. Expired/unknown tokens answer 403. Mock avatars are local SVGs.
- **Rationale**: same as 014/016; stateful mock lets E2E prove persistence across reloads.

## R10. Constitution env row
`PROFILE_API_MODE`: `live` only in production and only with `AUTH_API_MODE=live`; otherwise the stateful mock answers profile reads, saves, avatar changes and both catalogs (occupations and avatars), so E2E is deterministic and offline-safe. Implementation note: in live mode the occupations reuse register's cached read; in mock mode they are the mock copy of production's 15-item catalog.

## R11. noindex
`metadata.robots = { index: false, follow: false }`; no canonical/Open Graph; robots.ts already disallows `/admin`; the sitemap has no admin entries (asserted by a test).

## R12. Assets and images
Avatars render with `<Image unoptimized>` as the header does (S3 host not in `remotePatterns`); default avatar `/images/avatars/avatar.png`. Fallback for a broken image is not needed (background `#212121` as legacy).

## R13. Risks
1. Real `GET /profile/` payload unobserved: mapper is lenient and unit-tested with variants (id/name/free-text occupation, missing fields, other date formats); live enabling needs a maintainer check.
2. `POST /profile/info/` with disabled fields is legacy behaviour; kept.
3. Parity screenshots are limited to the shell and the guest redirect on production; the authenticated page is compared with the legacy SCSS numbers.
4. Next 16 `proxy.ts` runs on every matched request incl. prefetch: only a cookie presence check there.
