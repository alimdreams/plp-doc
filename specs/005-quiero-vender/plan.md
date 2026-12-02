# Implementation Plan: Wizard "Quiero vender"

**Branch**: `005-quiero-vender` | **Date**: 2026-09-23 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/005-quiero-vender/spec.md`

## Summary

Migrar el wizard público de 3 pasos `/quiero-vender/paso/[step]` y su
página de gracias. Es el primer wizard y el primer formulario con envío del
proyecto.

- **Contenido**: se obtiene del servidor (`want-to-sell-page/1/`), con
  revalidación de 1 h.
- **Formularios**: React Hook Form + Zod por paso, máscara de moneda con
  `react-imask` y reCAPTCHA v2 con un wrapper propio.
- **Borrador**: store de Zustand persistido.
- **Guard de pasos**: en `proxy.ts`, contra una cookie httpOnly de avance
  escrita por Server Actions (Principios V y VI).
- **Envío**: una Server Action valida de nuevo, arma el payload de Angular
  y **solo en producción** llama a la API real. En el resto usa un backend
  simulado determinista (Clarificación Q1).
- **Errores**: toasts con `sonner`.
- **Paridad**: contra producción, replicando el `mat-form-field outline` de
  Material.

## Technical Context

- **Language/Version**: TypeScript 5 (strict), React 19.2, Next.js 16.3 (App
  Router, Turbopack, `proxy.ts`).
- **Primary Dependencies**:
  - Nuevas, todas mandadas por el Principio I: `react-hook-form`, `zod`,
    `@hookform/resolvers` y `react-imask`.
  - Ya instaladas: `zustand`, `sonner`, shadcn/base-ui (se agrega `select`
    con la CLI) y Tailwind 4.
- **Storage**:
  - cookie httpOnly `wts_progress` (avance);
  - `localStorage` `wts_draft` (borrador de formulario, sin datos de
    sesión);
  - Data Cache de Next para el contenido, con la tag
    `want-to-sell-content`.
- **Testing**: Vitest + RTL (esquemas, mappers, `resolveStepRedirect`,
  `buildSubmitPayload`, acciones, componentes) y Playwright E2E del flujo
  completo con el backend simulado.
- **Target Platform**: navegadores modernos, 375 a 1440px o más.
- **Project Type**: web app (Next.js, un solo proyecto).
- **Performance Goals**: cambio de paso en menos de 1 s. Guard resuelto
  antes del render, sin parpadeo.
- **Constraints**:
  - nunca un envío real fuera de producción;
  - el navegador nunca llama a `api.pasalaposta.com`;
  - sin `localStorage` para el guard;
  - paridad de 4px o menos.
- **Scale/Scope**: 3 rutas, 2 endpoints, `proxy.ts` nuevo, unos 12
  componentes y 3 Server Actions.

## Constitution Check

*GATE: se evalúa antes de Phase 0 y de nuevo después de Phase 1.*

| Principio | Cumplimiento | Estado |
|---|---|---|
| I. Stack fijo | RHF + Zod, `react-imask`, `sonner`, Zustand y shadcn/base-ui. El reCAPTCHA es un wrapper propio sin dependencia (R7). | ✅ |
| II. Features | `features/want-to-sell/` con `index.ts`. Los campos outline quedan en la feature hasta que haya un segundo wizard (R11). | ✅ |
| III. Server por defecto | Páginas, contenido, stepper, gracias y errores son Server Components. Client: los formularios de cada paso, el reCAPTCHA y el store. | ✅ |
| IV. Estados explícitos | `SectionState<WantToSellContent>` con loading, empty y error. `SubmitResult` tipado; `httpClient` nunca lanza. | ✅ |
| V. Auth / guards de wizard | `SellGuard` → `proxy.ts` contra la cookie httpOnly `wts_progress`, nunca contra `localStorage` (R2). El borrador en `localStorage` no es de sesión (R3). | ✅ |
| VI. Mecánicas Next 16 | `proxy.ts` con `matcher` acotado a `/quiero-vender/paso/:step*` (el de `/admin` llegará con su módulo). `params` con `await`. Script de reCAPTCHA auditado sin librería CommonJS. | ✅ |
| VII. TDD ≥80% | Tests primero para esquemas, `resolveStepRedirect`, `buildSubmitPayload`, simulado/live, acciones y componentes. E2E obligatorio (el wizard es un flujo completo). | ✅ |
| VIII. Alias y lint | `@core`, `@shared` y `@features`; cero warnings. | ✅ |
| IX. SEO | Paso 1 con metadata y en el sitemap; pasos 2/3 y gracias `noindex`. | ✅ |
| Variables de entorno | Se agregan `WANT_TO_SELL_SUBMIT_MODE` y `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` a la tabla de la constitución. | ✅ |

**Re-check post-diseño**: sin violaciones.

## Project Structure

### Documentation (this feature)

```text
specs/005-quiero-vender/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/want-to-sell-api.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
proxy.ts                                   # NUEVO: guard de pasos (R2)

app/(public)/quiero-vender/
├── page.tsx                               # redirect → /paso/1
├── paso/[step]/
│   ├── page.tsx                           # WantToSellStepPage (await params)
│   ├── loading.tsx
│   └── __tests__/metadata.test.ts

app/(standalone)/quiero-vender/
└── gracias/[type]/page.tsx                # WantToSellThanksPage (sin header/footer/WhatsApp)

features/want-to-sell/
├── index.ts
├── types.ts                               # WantToSellContent, Option, Draft, SubmitResult
├── constants.ts                           # tag, cookie, clave del store, correos del backend simulado
├── client.ts                              # fetchWantToSellContent + mapper
├── schemas.ts                             # Zod: personType, assets, contact (+ refine jurídica)
├── actions.ts                             # "use server": completeStep, submitWantToSell, retry
├── lib/
│   ├── step-guard.ts                      # resolveStepRedirect (puro, lo usa proxy.ts)
│   ├── submit-payload.ts                  # buildSubmitPayload, toNumber
│   ├── submit-errors.ts                   # port de AppUtils.showErrors
│   └── mock-backend.ts                    # mockSubmitWantToSell (determinista)
├── stores/use-want-to-sell-draft.ts       # Zustand + persist (wts_draft)
├── components/
│   ├── wizard-stepper.tsx                 # app-step-component: título, subtítulo, 3 círculos
│   ├── person-type-step.tsx               # paso 1 ("use client")
│   ├── assets-step.tsx                    # paso 2 ("use client")
│   ├── contact-step.tsx                   # paso 3 ("use client") + reCAPTCHA + envío
│   ├── step-form-layout.tsx               # .steps-form: header, content y footer con botones
│   ├── fields/outlined-field.tsx          # mat-form-field outline (input/textarea)
│   ├── fields/outlined-select.tsx         # sobre components/ui/select
│   ├── fields/asset-checkbox-list.tsx
│   ├── want-to-sell-skeleton.tsx
│   ├── want-to-sell-error.tsx
│   └── thanks.tsx                         # app-thank-component
└── __tests__/…

shared/components/recaptcha.tsx            # wrapper v2 explícito (R7)
components/ui/select.tsx                   # shadcn (base-ui)
app/sitemap.ts                             # + /quiero-vender/paso/1
.specify/memory/constitution.md            # + 2 variables de entorno
e2e/quiero-vender.spec.ts
vitest.config.ts                           # coverage.include += features/want-to-sell/**, proxy.ts
```

**Structure Decision**: se sigue el patrón de 003/004. Lo nuevo es
`proxy.ts` en la raíz, el primero del proyecto, con una única función pura
testeable (`resolveStepRedirect`) para que la lógica del guard no quede
enterrada en el proxy.

La página de gracias es independiente en producción (sin header, footer ni
widget de WhatsApp). Como ese chrome vive en `app/(public)/layout.tsx` y el
layout raíz no tiene ninguno, la página va en el grupo `app/(standalone)/`;
la URL no cambia.

## Complexity Tracking

Sin violaciones.

## Riesgos y seguimiento

- **reCAPTCHA en local** (Q2): si `localhost` no está permitido en la site
  key, no se puede enviar a mano en local. Los E2E no se ven afectados.
- **Paridad del `mat-form-field`**: Material tiene muchos detalles (label
  flotante, alto, color del foco). Se mide en vivo; es la tarea de paridad
  más costosa.
- **Envío real**: el default del modo es `mock`, así que un deploy sin la
  variable **no** envía. Esto debe quedar en el checklist de deploy de
  producción (`WANT_TO_SELL_SUBMIT_MODE=live`).
- **Primer `proxy.ts`**: su `matcher` debe quedar acotado para no correr en
  assets ni en otras rutas.
