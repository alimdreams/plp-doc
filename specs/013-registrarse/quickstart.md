# Quickstart: "Registrarse"

## 1. Environment

`.env.local`: `REGISTER_SUBMIT_MODE=` (empty → mock backend). Only the
production deploy sets `live`. Never set it locally.

## 2. Unit tests

```sh
npx vitest run features/register shared features/want-to-sell app
npx vitest run --coverage   # features/register ≥ 80% (target 100%)
```

## 3. Build on port 3100 (3000 is the user's dev server)

```sh
npx next build && PORT=3100 npx next start -p 3100
```

## 4. E2E

```sh
PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/registrarse.spec.ts --workers=1
```

Flows: natural person → `/registrarse/gracias/1`; company →
`/registrarse/gracias/2`; empty submit (7 messages, focus on Nombres);
partial values (age, format, phone, passwords, RUC); backend 400/500 toasts
(`rechazo@` / `error@pasalaposta.test`); `/registrarse/paso/3` redirect;
thank-you page; the browser never calls `api.pasalaposta.com`.

## 5. Parity

Compare screenshots and boxes of production and `:3100` at
1440/1024/768/375 (empty, errors, company, thanks). Production is read only:
every non-GET to the API is aborted and the form is never submitted with a
solved reCAPTCHA.

## 6. Cleanup

Stop the `:3100` server, remove scratch scripts outside the repo, restore
`test-results/` (`git checkout -- test-results` if tracked).
