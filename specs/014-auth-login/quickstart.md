# Quickstart: Auth — login, session and logged-in header

## 1. Run

```bash
npm run dev                      # mock backend (AUTH_API_MODE unset)
```

Open `/auth/login`, type any identifier and password, solve the reCAPTCHA
and press "Iniciar sesión": the header shows `postor | 100001`,
`Saldo USD 1,234.5`. Mock identifiers: see research R5.

Production only: `AUTH_API_MODE=live`.

## 2. Tests

```bash
npx vitest run core/auth features/auth features/layout shared app proxy
npx vitest run --coverage
```

## 3. Build + E2E (port 3100, never 3000)

```bash
npx next build && npx next start -p 3100 &
PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/auth-login.spec.ts
```

`e2e/auth-login.spec.ts` covers: disabled submit; login from a page and the
redirect back; header user block; dropdown items and paths; logout; bad
credentials and generic error toasts; zero-balance tooltip and dismissal;
403 invalidation; guest-only guard; `/ingresar` redirect; forgot (success,
400-email, invalid email); reset (messages, success, missing token).

## 4. Opt-in live login (manual)

```bash
npx next start -p 3100 &
E2E_LIVE_LOGIN=1 PLAYWRIGHT_BASE_URL=http://localhost:3100 \
  npx playwright test e2e/auth-login-live.spec.ts --headed
```

Needs `E2E_LOGIN_EMAIL`/`E2E_LOGIN_PASSWORD` in the environment (never in
files). A human solves the reCAPTCHA; the spec only reads the header and
logs out.
