# Quickstart: Mi perfil

Contracts: [pages](./contracts/pages.md), [api](./contracts/api.md), [actions](./contracts/actions.md); data: [data-model](./data-model.md).

## 1. Run and manual checks (mock, port 3600 only)

```bash
AUTH_API_MODE= PROFILE_API_MODE= npx next build && AUTH_API_MODE= PROFILE_API_MODE= npx next start -p 3600
```

1. Guest: open `http://localhost:3600/admin/perfil` -> `/auth/login?returnUrl=%2Fadmin%2Fperfil`; log in with any credentials -> back on the profile.
2. Card: avatar, "Cambiar avatar", "Bienvenido", "Juan Pérez"; tab "Datos personales" prefilled, document fields disabled; save -> "Datos actualizados".
3. `#contrasenia`: code/alias disabled; wrong current password `incorrecta` shows the backend message; a valid change clears the fields.
4. Avatar dialog: pick one; card and header change; reload keeps it.
5. `empresa@pasalaposta.test` login: company block visible and required; occupation "Otro" free text prefilled.
6. Raw HTML of the page: `<meta name="robots" content="noindex, nofollow">`; `/sitemap.xml` has no `/admin`.

## 2. Tests and gates

```bash
npx vitest run
npx vitest run --coverage
npx tsc --noEmit
npm run lint -- --max-warnings=0
npx next build
PLAYWRIGHT_BASE_URL=http://localhost:3600 npx playwright test e2e/perfil.spec.ts --repeat-each=3
```

Stop the server only by the PID listening on `:3600` (`lsof -ti tcp:3600`, then `kill <pid>`); never `pkill`.

## 3. Parity and Lighthouse

Production (GET only): guest redirect behaviour and the shell at 1440/1024/768/375; the authenticated page against the legacy SCSS numbers of the source map (§2). Lighthouse mobile on the login-redirect-free mock page:
`npx lighthouse http://localhost:3600/admin/perfil` needs a session cookie; use the Playwright-authenticated storage state or `--extra-headers` with the mock `plp_session` cookie.
