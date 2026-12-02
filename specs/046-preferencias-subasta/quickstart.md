# Quickstart: Auction Preferences (046)

How to run and validate the feature. Contracts: [contracts/](./contracts/). Types and rules: [data-model.md](./data-model.md).

## Prerequisites

- `pnpm install` done; `.env.local` has `NEXT_PUBLIC_API_URL` pointing at a backend that serves `GET /api/auction-preferences/` (do not commit env files).
- The backend catalog has at least 4 options (admin "Preferencias de subasta").
- Test accounts: **A** with no preferences (login reports `missing_fields.auction_preferences: true`, other flags `false`); **B** with 3 saved preferences; **C** with no preferences and a missing cell phone.

## Automated checks

```bash
pnpm vitest run features/auction-preferences app/api/auction-preferences core/auth/__tests__ features/profile-required features/profile features/register
pnpm vitest run --coverage features/auction-preferences     # ≥ 80 % statements/branches
pnpm tsc --noEmit
pnpm eslint features/auction-preferences app/api/auction-preferences core/auth features/profile-required features/profile features/register   # zero warnings
pnpm test:e2e -- e2e/profile-required-live.spec.ts           # opt-in live check (skipped unless its env vars are set)
```

Do not run `next build`; do not run `prettier --write` on whole files.

## Manual scenarios (`pnpm dev`)

| # | Scenario | Steps | Expected |
|---|---|---|---|
| Q1 | Catalog route (FR-001) | `curl -s http://localhost:3000/api/auction-preferences` | `200 {"preferences":[{"id":…,"name":…}, …]}` in alphabetical order, no cookie needed |
| Q2 | Modal, preferences only (US1) | Log in as A | Modal "Completa tus datos" shows only "Preferencias de subasta", hint "Elige al menos 3 tipos de subasta que te interesan.", all unchecked, focus on the first checkbox |
| Q3 | Below minimum (US1-3) | Check 2, press "Guardar" | Nothing sent (no request in devtools); "Selecciona al menos 3 preferencias." under the group |
| Q4 | Save (US1-4, SC-004) | Check 3, "Guardar" | Modal closes; reload and navigate: it does not reopen; `/admin/perfil` shows the 3 checked |
| Q5 | Mixed fields (US1-2) | Log in as C | Cell phone and preferences together; one "Guardar" sends both (`auction_preferences` and `cell_phone` in one `POST /profile/info/`) |
| Q6 | Not missing (US1-5, SC-003) | Log in as B | No modal |
| Q7 | Old session (FR-006) | With a session cookie created before the deploy, reload | Still logged in; no preferences group |
| Q8 | Profile edit (US2) | As B open `/admin/perfil`, uncheck one, check another, save; reload | New set checked; success toast as today |
| Q9 | Profile below minimum (US2-3) | Uncheck until 2 remain | Minimum message under the group; "Guardar" disabled (open question 1) |
| Q10 | Register (US3) | `/registrarse`, fill the form, check 3, solve reCAPTCHA, submit | Registration succeeds; logging in with that user shows no preferences prompt; profile shows the 3 |
| Q11 | Register below minimum (US3-2) | Submit with 1 checked | Not sent; minimum message under the group with the other field errors; focus moves to the first invalid field |
| Q12 | Catalog failure (US4-1/2) | Point the catalog upstream at a failing backend (or block `/api/auction-preferences` in devtools), open each place | "No pudimos cargar las preferencias." + "Reintentar"; form not submittable; unblock and press "Reintentar" → checkboxes appear |
| Q13 | Backend rejection (US4-3) | Covered by action tests (`400 {"auction_preferences": [...]}`) | Backend message under the group; values kept |
| Q14 | Small/empty catalog (Edge Cases) | Covered by rules, gate and field tests (sizes 0, 1, 2) | Size 2 → "al menos 2"; size 1 → singular copy; size 0 → group hidden, prefs-only modal does not open |
| Q15 | Accessibility (FR-016, SC-006) | Keyboard only: Tab into the group, Space to toggle; screen reader on the error | Legend announced as the group name; hint and error read; error announced on appearance; axe in the E2E reports no serious/critical issues |
| Q16 | Layout | 375, 768, 1440 px in the modal, profile and register | 1 column below 480 px, 2 from 480 px; labels wrap; no horizontal scroll |
