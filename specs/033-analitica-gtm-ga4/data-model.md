# Data Model: Site analytics (GTM)

## 1. Tracker configuration (`core/analytics/config.ts`)

| Item | Source | Rule |
| --- | --- | --- |
| GTM id | `NEXT_PUBLIC_GTM_ID` | used only when `NODE_ENV === "production"` and `^GTM-[A-Z0-9]+$` (trimmed); else analytics off |
| Facebook verification token | constant `oxipbauyn910btstiimoge79n5ck40` | always rendered (root metadata) |
| GA4 id, Meta Pixel id | inside the GTM container | not read by the site (`NEXT_PUBLIC_GA4_MEASUREMENT_ID` unused) |

## 2. Data-layer entries (`window.dataLayer: unknown[]`)

| Entry | Pushed by | When |
| --- | --- | --- |
| `{ "gtm.start": <ms>, event: "gtm.js" }` | official snippet inside the loader | once, on activation |
| `{ event: "pageview", page: string }` | `pushPageView` via `GtmPageView` | each in-app navigation after the first page, after the title settles |
| `{ event: "custom", eventName: "user-registration" }` | `pushCustomEvent` via `DataLayerEvent` | once per arrival on `/registrarse/gracias/{type}` |

`page` = `pathname` + `?` + query when non-empty. No other fields; never PII (FR-017). Pushes are no-ops
when `window.dataLayer` is not an array (analytics off).

```ts
type PageViewEntry = { event: "pageview"; page: string };
type CustomEventEntry = { event: "custom"; eventName: string } & Record<string, string | number | boolean>;
```

## 3. Loader state (inside the inline script)

`idle` →(qualifying interaction | 3500 ms | hidden at start)→ `loaded` (listeners and timer removed;
snippet run once). `firstMousemoveIgnored: boolean`. No transition back.

## 4. `GtmPageView` state

`lastPage: string | null` (first value = landing page, not pushed), `lastTitle: string`, `pending: { page,
observer, timer } | null`.
