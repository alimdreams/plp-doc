# Contract: `/sustentabilidad` HTTP behaviour

| # | Request | Response | Spec |
| --- | --- | --- | --- |
| C1 | `GET /sustentabilidad` | `308`, `Location: /apoyo-social` | FR-001, SC-001 |
| C2 | `GET /sustentabilidad?utm_source=x` | `308`, `Location: /apoyo-social?utm_source=x` | FR-002, SC-002 |
| C3 | `GET /sustentabilidad/` (follow) | `308` → `/sustentabilidad`, `308` → `/apoyo-social`, then `200` | FR-002, scenario 3 |
| C4 | `GET /sustentabilidad/x` | not handled by this rule (site's unknown-URL behaviour) | Edge case, FR-004 |
| C5 | `GET /sitemap.xml` | contains `/apoyo-social`; no `/sustentabilidad` | FR-005, SC-003 |

Config declaration (in `next.config.ts` `redirects()`, alongside the legacy-path rules):

```ts
// Angular's /sustentabilidad page is retired (specs/035-sustentabilidad, DV1): permanent (308), unlike
// the temporary wildcard rules above, so search engines move the URL to /apoyo-social.
{ source: "/sustentabilidad", destination: "/apoyo-social", permanent: true },
```

Never: a route under `app/**/sustentabilidad`, a 307, or a 404 for C1–C3.
