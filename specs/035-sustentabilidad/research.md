# Research: Retire "Sustentabilidad"

No `NEEDS CLARIFICATION` remained after the 2026-11-11 clarification. These notes pin the framework
behaviour the plan relies on.

## R1 — Status code: `permanent: true` → 308

- **Decision**: `{ source: "/sustentabilidad", destination: "/apoyo-social", permanent: true }`.
- **Rationale**: Next 16.3.6 `redirects.md`: "`permanent` `true` … will use the 308 status code which
  instructs clients/search engines to cache the redirect forever". The page is retired (owner, DV1), so the
  URL's ranking must move to `/apoyo-social` (FR-001, SC-001).
- **Alternatives considered**: `permanent: false` (307) like the site's wildcard rules — rejected, those
  mirror Angular's in-app `**` children, not a retired indexed page; `statusCode: 301` — rejected, 308 is
  Next's documented default for permanent and keeps the method; a `page.tsx` calling `permanentRedirect()` —
  rejected, it creates a route (FR-006, SC-004) and renders work for no gain.

## R2 — Query string and trailing slash

- **Decision**: rely on Next defaults; no `has`/`missing`, no `trailingSlash` change.
- **Rationale**: `redirects.md`: "When a redirect is applied, any query values provided in the request will
  be passed through to the redirect destination" (FR-002, SC-002). With the default `trailingSlash: false`,
  Next answers `/sustentabilidad/` with a 308 to `/sustentabilidad`, then this rule's 308 — only permanent
  hops (scenario 3).
- **Alternatives considered**: an explicit `/sustentabilidad/` source — rejected, redundant with the
  built-in normalisation.

## R3 — Sitemap

- **Decision**: no change to `app/sitemap.ts`.
- **Rationale**: it already lists `/apoyo-social` and has no `/sustentabilidad` entry (FR-005); the
  clarification fixes "sitemap unchanged". Checked by quickstart Q4 instead of a new test, to keep the change
  to the config and its test (SC-004).
- **Alternatives considered**: a new `app/sitemap.ts` unit test — rejected for this spec (scope), the
  sitemap calls the auctions/blog data layer and would need `startLocalApi` just to prove an absence.

## R4 — Test technique

- **Decision**: extend `app/__tests__/next-config.test.ts` with the existing pattern: `toContainEqual` on
  the rule, then `pathToRegexp(source)` over all rules for `/sustentabilidad` (true), `/sustentabilidad/x`
  (false) and `/apoyo-social` (false, no loop).
- **Rationale**: same matcher Next uses for `redirects()` sources; consistent with the 015/016/017/025/027
  cases (FR-004).
- **Alternatives considered**: an HTTP test against `next start` — kept as a manual quickstart check only.
