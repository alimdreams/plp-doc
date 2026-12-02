# Contract: GTM loading (HTML and activation)

## 1. HTML emitted

| Condition | `<head>` | start of `<body>` |
| --- | --- | --- |
| `getGtmId()` = `"GTM-XXXX"` (production) | `<meta name="facebook-domain-verification" content="oxipbauyn910btstiimoge79n5ck40">` + inline `<script id="gtm-loader">` (beforeInteractive) | `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-XXXX" height="0" width="0" style="display:none;visibility:hidden" title="Google Tag Manager"></iframe></noscript>` |
| `getGtmId()` = `null` (empty id, invalid id, `NODE_ENV !== "production"`) | verification meta only | nothing |

Never in any HTML/JS: `fbq`, `fbevents.js`, `gtag/js`, `UA-` (SC-008).

## 2. Components (`core/analytics/`)

| Export | File | Kind | Props |
| --- | --- | --- | --- |
| `getGtmId(env?)` | `config.ts` | pure | `env` defaults to `process.env` |
| `buildGtmLoaderScript(gtmId)` | `gtm-loader.ts` | pure | throws on an id not matching `^GTM-[A-Z0-9]+$` |
| `GtmScript` | `gtm-script.tsx` | Server Component | `gtmId` |
| `GtmNoScript` | `gtm-noscript.tsx` | Server Component | `gtmId` |
| `GtmPageView` | `gtm-page-view.tsx` | Client | none |
| `DataLayerEvent` | `data-layer-event.tsx` | Client | `eventName`, `params?` |
| `pushPageView`, `pushCustomEvent` | `data-layer.ts` | client-safe | see data-layer.md |

Root layout (`app/layout.tsx`):

```tsx
const gtmId = getGtmId();
<html …><body …>{gtmId ? <GtmNoScript gtmId={gtmId} /> : null}
  <AppProviders>{children}</AppProviders>
  {gtmId ? <><GtmScript gtmId={gtmId} /><Suspense fallback={null}><GtmPageView /></Suspense></> : null}
</body></html>
```

## 3. Activation (loader script)

| # | Event | Result |
| --- | --- | --- |
| A1 | page parsed | `window.dataLayer` exists (`[]` or existing); container not requested |
| A2 | first `mousemove` | ignored |
| A3 | `keyup`, `mouseover`, `mouseout` | ignored (any number) |
| A4 | second `mousemove`, or `keydown`/`mousedown`/`mouseup`/`touch*`/`wheel`/`click`/`dblclick`/`input`/`visibilitychange` | activate |
| A5 | 3500 ms without A4 | activate |
| A6 | `document.hidden` at start | activate immediately |
| A7 | activation | once: timer cleared, all listeners removed, yield (rAF / `setTimeout` if hidden), push `{gtm.start, event:"gtm.js"}`, insert `<script async src="https://www.googletagmanager.com/gtm.js?id=ID">` before the first script; errors swallowed |
| A8 | client navigations | loader never runs again (beforeInteractive runs once per document) |
