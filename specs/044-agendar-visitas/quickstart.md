# Quickstart: Schedule an Auction Visit (044)

> **Changed 2026-11-30** (owner): the `VISITS_API_MODE=mock pnpm dev` step below no longer applies. The mock was removed, so `pnpm dev` runs against the real visits API. Kept as history.

How to run and validate the feature. Contracts: [contracts/](./contracts/). States and types: [data-model.md](./data-model.md).

## Prerequisites

- `pnpm install` done; `.env.local` already has `NEXT_PUBLIC_API_URL` (do not commit env files).
- A test account that can log in, and the `uid` of an **online** auction whose detail has a company (`company.id`).

## Run with the simulated visits API

```bash
VISITS_API_MODE=mock pnpm dev
```

`VISITS_API_MODE` is server-only (`mock` | `live`, default `live`; constitution "Variables de Entorno"). Bookings live in server memory and disappear when the dev server restarts.

## Automated checks

```bash
pnpm test -- features/auction-visits app/api/auctions/online/[uid]/scheduled-visit app/api/auctions/online/[uid]/visit-availability features/auctions/__tests__/auction-detail-page.test.tsx
pnpm test:coverage -- features/auction-visits      # ≥ 80 % statements/branches
pnpm lint                                           # zero warnings
pnpm exec tsc --noEmit
pnpm test:e2e -- e2e/agendar-visitas.spec.ts        # guest case always; logged-in cases opt-in (below)
```

Opt-in logged-in E2E (dev server started with `VISITS_API_MODE=mock`): set `E2E_VISITS=1`, `E2E_VISITS_UID=<online uid>`, `E2E_VISITS_STORAGE_STATE=<absolute path to a logged-in storage state>` in the shell (never in files).

## Manual scenarios (mock mode)

| # | Scenario | Steps | Expected |
|---|---|---|---|
| Q1 | Guest (US4) | Logged out, open `/subastas/{uid}`, press "Agenda tu visita" in the stats row | Dialog with intro and "Inicia sesión para agendar tu visita"; no date/time fields. The link goes to `/auth/login?returnUrl=%2Fsubastas%2F{uid}%23visitas`; after login you are back on the same auction and the dialog opens by itself with the form |
| Q2 | Public HTML (FR-019, FR-002) | `curl -s http://localhost:3000/subastas/{uid} \| rg -c "Cañete"` and `\| rg -c "Agenda tu visita"` | `0` and ≥ `1`: the HTML has the button with its default label and no visit data |
| Q3 | Book date + time (US1) | Logged in: press the button, choose a date, a time chip, press "Agenda tu visita" | Busy button, then "¡Listo!…" and "Detalle de tu visita agendada" with Fecha, Hora, Ubicación, Dirección, Referencia, "Ver en Google Maps" (new tab), footer "Cerrar". Focus on the title. The header button now reads "Visita: … · …" with a check icon. Reload → same label; pressing it opens the detail directly |
| Q4 | Pre-taken slot | Before Q3 on a fresh server, choose the first date | No `12:00 pm` chip |
| Q5 | Clear time on date change | Choose a date + time, switch to a date without that time | No chip selected, button disabled; before any date the "Hora" group shows "Elige una fecha primero" |
| Q6 | Companions (US2) | Add 2 companions with valid data | "Agregar acompañante" disappears at 2; footer summary "… · 2 acompañantes"; detail lists both |
| Q7 | Companion validations | DNI `1234567`; CE `12345678`; Pasaporte `12345`; name `A`; same document twice; your own document | Inline error on the field; nothing sent |
| Q8 | Remove + renumber | Two companions, remove #1 | Remaining block becomes "Acompañante 1" with its data |
| Q9 | Slot taken (US3-1) | Two logged-in accounts (two browsers) choose the same date/time; submit A, then B | B shows "Ese horario ya fue tomado. Elige otro."; time cleared; date and companions kept; that chip is gone |
| Q10 | Already booked (US3-2) | Same account, two tabs with the dialog open on the form; book in tab 1, submit in tab 2 | Tab 2 switches to the detail |
| Q11 | Session expired (US3-4) | With the form open, delete the session cookie in devtools, submit | Dialog shows the guest state with "Tu sesión expiró…"; header shows guest; button back to "Agenda tu visita" |
| Q12 | Failure + retry (US3-5) | Restart with `VISITS_API_MODE=live` (the real API does not exist yet), reload, open the dialog | "No pudimos cargar las visitas" + "Reintentar"; the button keeps its default label |
| Q13 | Empty availability (US3-6) | Unit test only (mock always has dates); see `visits-trigger.test.tsx` | "Por ahora no hay horarios disponibles…" |
| Q14 | Hash + keyboard (FR-021, FR-015) | Open `/subastas/{uid}#visitas` logged in; Tab to the chips, use arrow keys; press Escape | Dialog opens by itself; one tab stop on the chips, arrows move the selection; Escape closes, the address loses `#visitas` (Back does not reopen it) and focus is on the button |
| Q15 | Layout (US5, SC-004) | Devtools at 375, 768, 1440 px and 1366×768, each dialog state (guest, loading, form 0/2 companions, error, detail) | Stats row does not move on load; right column identical to before (no visits content, terms checkbox visible at 1366×768). Centered dialog ≥ 768 px, bottom sheet < 768 px; header and footer stay visible while the body scrolls; no horizontal scroll; companion type/number on one row (body ≥ 328 px); detail in two columns at 768/1440 (body ≥ 480 px), one column at 375 |
| Q16 | Other kinds unchanged | Open a sealed and a multiple auction | Sealed: 016 "Reservar visita" dialog unchanged. Multiple: same button and dialog since 2026-11-27 (User Story 6) |

## Switching to the real API later

1. Set `VISITS_API_MODE=live` (or unset it).
2. Confirm the path prefix and `details[].field` format with the backend (research R6).
3. Delete `features/auction-visits/service/mock/`, the `mock` branch in `select-visits-service.ts`, the mock tests, the env row and the constitution exception. No UI file changes (SC-006).
