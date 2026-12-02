# Quickstart: Mis subastas

Contracts: [pages](./contracts/pages.md), [api](./contracts/api.md), [actions](./contracts/actions.md); data: [data-model](./data-model.md).

## 1. Run and manual checks (mock, port 4100 only)

```bash
AUTH_API_MODE= npx next build && AUTH_API_MODE= npx next start -p 4100
```

1. Guest: open `/admin/mis-subastas` → `/auth/login?returnUrl=%2Fadmin%2Fmis-subastas`; log in with any credentials → back on the page.
2. Grid: 6 mock cards — one Online (with "ofertas" stat), one Sobre cerrado, one Múltiple (neither show "ofertas"), one won (green pill), one lost (red pill), one with no gallery photos (image shows no click affordance) and one missing `fee`/`auction_media` (renders with fallbacks, no crash).
3. Click a card's cover image (with photos) → gallery modal opens with navigation; Esc/backdrop closes it. Click the image of the no-photos card → nothing opens.
4. Click a heart → toggles immediately; reload the page → the toggled state persisted by the mock.
5. Force the mock to fail (reserved token/env flag, see mocks fixtures) → error state "No pudimos cargar tus subastas en este momento." with "Reintentar"; click it → list reloads.
6. `/admin/mis-subastas/x` lands on the page; raw HTML has `noindex, nofollow`.

## 2. Gates

```bash
npx vitest run && npx vitest run --coverage && npx tsc --noEmit && npm run lint -- --max-warnings=0 && npx next build
PLAYWRIGHT_BASE_URL=http://localhost:4100 npx playwright test e2e/mis-subastas.spec.ts --repeat-each=3
```

Stop the server only by the PID listening on `:4100` (`lsof -ti tcp:4100`, then `kill <pid>`); never `pkill`.

## 3. Parity and Lighthouse

Production (GET only): guest redirect and shell at 1440/1024/768/375; the authenticated grid against the legacy SCSS numbers of the source map (§2). Lighthouse mobile on the page with the mock `plp_session` cookie.
