# Quickstart: Favoritos

Contracts: [pages](./contracts/pages.md), [api](./contracts/api.md), [actions](./contracts/actions.md); data: [data-model](./data-model.md).

## 1. Run and manual checks (mock, port 4200 only)

```bash
AUTH_API_MODE= npx next build && AUTH_API_MODE= npx next start -p 4200
```

1. Guest: open `/admin/favoritos` → `/auth/login?returnUrl=%2Fadmin%2Ffavoritos`; log in with any credentials → back on the page.
2. Grid: page 1 renders online/sealed/multiple favorites (each with its own kind's badge, time wording and stats rule) plus one row with no recognisable `type` rendered as online (fallback). Every card, including the sealed one, shows a filled, interactive heart.
3. Click a sealed or multiple card's image → navigates to `/subastas-sobre-cerrado/{uid}` or `/subastas-multiples/{uid}` respectively, never `/subastas/{uid}`.
4. Press "Ver más" → page 2's cards append without losing page 1; the button disappears once there is no further page.
5. Click a heart → the card is removed from the grid immediately (no reload); reload the page → it stays gone.
6. Force the mock to fail (reserved token/env flag, see mocks fixtures) → error state with "Reintentar"; click it → list reloads.
7. `/admin/favoritos/x` lands on the page; raw HTML has `noindex, nofollow`.

## 2. Gates

```bash
npx vitest run && npx vitest run --coverage && npx tsc --noEmit && npm run lint -- --max-warnings=0 && npx next build
PLAYWRIGHT_BASE_URL=http://localhost:4200 npx playwright test e2e/favoritos.spec.ts --repeat-each=3
```

Stop the server only by the PID listening on `:4200` (`lsof -ti tcp:4200`, then `kill <pid>`); never `pkill`.

## 3. Parity and Lighthouse

Production (GET only): guest redirect and shell at 1440/1024/768/375; the authenticated grid against the legacy SCSS numbers of the source map (§2), noting the deliberate grid-layout deviation (research R7). Lighthouse mobile on the page with the mock `plp_session` cookie.
