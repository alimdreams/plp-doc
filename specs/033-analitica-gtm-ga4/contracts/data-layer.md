# Contract: data-layer pushes

## 1. Helpers (`core/analytics/data-layer.ts`)

```ts
export function pushPageView(page: string): void;      // { event: "pageview", page }
export function pushCustomEvent(eventName: string, params?: Record<string, string | number | boolean>): void;
// { event: "custom", eventName, ...params }
```

Both are no-ops (no throw) when `typeof window === "undefined"` or `!Array.isArray(window.dataLayer)`.
`window.dataLayer` is created only by the production loader, so outside production nothing is pushed
(FR-014).

## 2. Page views (`GtmPageView`)

| # | Situation | Pushes |
| --- | --- | --- |
| P1 | landing on any page (first render) | none |
| P2 | in-app navigation to `/subastas` | one `{event:"pageview", page:"/subastas"}` after `document.title` changes (≤ 1000 ms) |
| P3 | navigation to `/subastas-sobre-cerrado?type=company&id=3` | `page: "/subastas-sobre-cerrado?type=company&id=3"` |
| P4 | back / forward | one per completed navigation |
| P5 | `/auth` → redirect `/auth/login` | only `/auth/login` |
| P6 | same page re-render, no URL change (live rooms) | none |
| P7 | navigation while a previous push waits for its title | previous pushed immediately, then the new one waits |
| P8 | navigation before GTM activated | pushes queue in `dataLayer`, processed on activation |

## 3. Registration conversion

| # | Situation | Pushes |
| --- | --- | --- |
| R1 | arrival on `/registrarse/gracias/1` or `/2` (in-app, direct, reload) | exactly one `{event:"custom", eventName:"user-registration"}` |
| R2 | navigating away and around afterwards | none (plus normal pageviews) |
| R3 | `/gracias/1` → `/gracias/2` in-app | one more (new arrival) |
| R4 | non-production | none |

No push contains email, names, document numbers, user code/alias (FR-017).
