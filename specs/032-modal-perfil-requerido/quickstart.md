# Quickstart: Profile-required modal

Contracts: [session](./contracts/session.md), [server](./contracts/server.md), [ui](./contracts/ui.md).
Data: [data-model](./data-model.md). Decisions: [research](./research.md).

## 1. Tests (no network beyond 127.0.0.1)

```bash
npx vitest run core/auth shared/lib features/register features/profile features/profile-required app/api/auth app/api/occupations app/__tests__/site-layouts.test.tsx
npx vitest run --coverage        # features/profile-required ≥ 80 % statements/branches
npx tsc --noEmit
npm run lint -- --max-warnings=0
```

Expected: the Server Action and the Route Handler run against `startLocalApi`
(`core/__tests__/local-api.ts`) with the cookie jar (`core/auth/__tests__/cookie-jar.ts`); nothing mocks
`fetch` or `core/http-client`; the register and profile suites stay green after the message promotion
(R7) and the `selectAvatar` spread fix.

## 2. Manual check against QA (owner, local app)

Prerequisite: `npm run dev` (`:3000`) with `NEXT_PUBLIC_API_URL` pointing at QA; a QA account whose login
answer flags at least one field (the owner signs in by hand; the agent never types a password).

| # | Action | Expected |
| --- | --- | --- |
| M1 | Sign in with the flagged account, land on `/` | "Completa tus datos" with only the flagged fields (US1.1–1.2) |
| M2 | Press Escape, click the backdrop | Still open, no close button (US1.4) |
| M3 | Press "Guardar" empty | "(*) Campo requerido." on every shown field, nothing sent (Network tab: no Server Action POST) (US2.1) |
| M4 | Type `abc12 34` in "Teléfono", 8 digits, then "Guardar" | Only digits; "(*) Ingresa un teléfono válido de 9 dígitos." (US2.2) |
| M5 | Birth date `31/02/2000`, then a date 17 years ago | Format message, then "(*) Debes ser mayor de 18 años." (US2.3) |
| M6 | Choose "Otro", leave the text with spaces, "Guardar"; then switch to another option | "(*) Campo requerido." under "Especifica tu ocupación"; switching hides and empties it (US3.2–3.3) |
| M7 | Reload, open `/admin/perfil`, open a new tab | The modal is shown each time (US1.7) |
| M8 | Open `/auth/login` (signed out in another browser), a "gracias" page, `/en-vivo/{uid}` | No modal (US1.8) |
| M9 | Fill valid values, "Guardar" | "Guardando...", then the modal closes with no message; reload and navigate 10 times: never again (US1.5–1.6, SC-002) |
| M10 | (optional, needs a broken API) stop the API or block `/api/occupations` in DevTools, reload | Occupation field shows "No pudimos cargar las ocupaciones en este momento." + "Reintentar"; "Guardar" sends nothing; unblock + "Reintentar" loads the options (US3.6) |

M9 changes the QA account (its data is saved); do it last, with an account the owner is willing to
complete.

## 3. E2E (opt-in, read-only)

```bash
E2E_PROFILE_REQUIRED_STORAGE_STATE=/abs/path/next-qa-flagged-state.json npx playwright test e2e/profile-required-live.spec.ts
```

The storageState is produced by the owner after signing in to the local app with a flagged QA account
(the `plp_session` cookie carries the flags). The spec is skipped without the variable; it checks M1–M3,
M7 and M8 and never submits valid data.

## 4. Slice checkpoint (every slice in tasks.md)

`npx vitest run <slice paths>` green → `npx tsc --noEmit` exit 0 → `npm run lint -- --max-warnings=0`
exit 0 → one conventional commit with the slice's message (no AI attribution).

## 5. Visual sign-off (US5, SC-005)

At 1440/1024/768/375 compare the open modal (same flags) in Angular QA and in the local production build
(`next build && next start -p 3100`, stopped by PID: `lsof -ti tcp:3100 | xargs kill`). With the 031
harness dialog suite available, add a `D36.open` scenario and require ≤ 1 % differing pixels; otherwise
the owner signs off side by side. Record the result (and PQ4: surface padding/radius) in
`specs/_source-maps/ui-parity.md` row D36.
