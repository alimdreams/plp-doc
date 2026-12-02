---

description: "Task list for 005-quiero-vender"
---

# Tasks: Wizard "Quiero vender"

**Input**: Documentos de diseño en `specs/005-quiero-vender/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md,
contracts/want-to-sell-api.md, quickstart.md

**Tests**: son OBLIGATORIOS (Principio VII, Strict TDD). Los tests se
escriben primero y deben FALLAR.

**Convenciones heredadas**:
- La paridad se compara contra producción.
- El navegador nunca llama a `api.pasalaposta.com`.
- Las rutas van en español; los identificadores, en inglés.
- Se instala con `npm`.
- Se usan variantes arbitrarias `min-[768|992|1200px]:`, nunca mezcladas
  con `md:`, `lg:` o `xl:`.
- En los tests que importan código con `server-only`, agregar
  `vi.mock("server-only", () => ({}))`.

**⚠️ Seguridad de datos**: ninguna tarea envía una solicitud real. El modo
por defecto es `mock`, y la paridad en producción se mide **sin enviar**
nunca el paso 3.

## Formato: `[ID] [P?] [Story] Descripción`

---

## Phase 1: Setup

- [X] T001 Instalar dependencias del Principio I con `npm install react-hook-form zod @hookform/resolvers react-imask`. Verificar que quedan en `package.json`.
- [X] T002 [P] Agregar el componente shadcn `select` con `npx shadcn@latest add select` (crea `components/ui/select.tsx`, base-ui) y aplicarle `eslint --fix`, que en 004 hizo falta con `dialog.tsx`.
- [X] T003 [P] Agregar `"features/want-to-sell/**/*.{ts,tsx}"` y `"proxy.ts"` a `coverage.include`, y `"features/want-to-sell/index.ts"` a `coverage.exclude`, en `vitest.config.ts`.
- [X] T004 [P] Agregar `WANT_TO_SELL_SUBMIT_MODE` y `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` a la tabla "Variables de Entorno" de `.specify/memory/constitution.md`:
  - `WANT_TO_SELL_SUBMIT_MODE`: `live` solo en producción; por defecto, backend simulado.
  - `NEXT_PUBLIC_RECAPTCHA_SITE_KEY`: site key de reCAPTCHA v2; por defecto la de producción.

  Agregar `WANT_TO_SELL_SUBMIT_MODE=` vacío a `.env.local`, con un comentario.

---

## Phase 2: Foundational (bloqueante)

- [X] T005 [P] Crear `features/want-to-sell/constants.ts`:
  - `WANT_TO_SELL_CONTENT_TAG = "want-to-sell-content"` y `REVALIDATE_SECONDS = 3600`;
  - `PROGRESS_COOKIE = "wts_progress"`, `DRAFT_STORAGE_KEY = "wts_draft"` y `STEP_PATH = (n) => "/quiero-vender/paso/" + n`;
  - `MOCK_REJECT_EMAIL = "rechazo@pasalaposta.test"` y `MOCK_ERROR_EMAIL = "error@pasalaposta.test"`;
  - `RECAPTCHA_SITE_KEY_DEFAULT = "6Lcb1YAaAAAAADS6FcR_ch2qa-QnggBTa8-3KGZE"`.
- [X] T006 [P] Crear `features/want-to-sell/types.ts` según `data-model.md`: `Option`, `StepCopy`, `WantToSellContent`, `PersonType = "1" | "2"`, `AssetsDraft`, `ContactDraft`, `WantToSellDraft` y `SubmitResult`.
- [X] T007 [P] Test en `features/want-to-sell/__tests__/client.test.ts`, mockeando `@core/http-client`, con el payload real de `contracts/want-to-sell-api.md`:
  - Llama `get("/want-to-sell-page/1/", { next: { revalidate: 3600, tags: ["want-to-sell-content"] } })`.
  - Mapea títulos, subtítulos, `steps[1..3]`, `business*` y las 3 listas en orden.
  - `thanks.*.descriptionHtml` sale limpio.
  - Da `error` si falla el HTTP, si el cuerpo no es objeto, o si `interests` o `document_types` vienen vacíos.
  - Ignora `page_title` y `register`.
- [X] T008 Implementar `features/want-to-sell/client.ts` con `fetchWantToSellContent()` y la interfaz privada `RawWantToSellContent`. Nunca lanza. Depende de T005–T007.
- [X] T009 [P] Test en `features/want-to-sell/__tests__/schemas.test.ts`:
  - `personTypeSchema` acepta solo `"1"` y `"2"`.
  - `assetsSchema`:
    - `interests` vacío → "(*) Campo requerido.";
    - `activePrice` vacío → "(*) Campo requerido";
    - `activePrice` "USD 1,250" es válido;
    - `description` vacía → requerido; con 501 caracteres, inválida.
  - `contactSchema(personType)`:
    - campos obligatorios;
    - correo con el regex de Angular;
    - `documentNumber` con `/^-?[\d.]+(?:e-?\d+)?$/`;
    - `cellPhone` solo dígitos;
    - `recaptcha` obligatorio;
    - con `"2"` exige `businessName`, `businessNumber` (dígitos), `businessArea` y `businessAddress`; con `"1"` no los exige.
- [X] T010 Implementar `features/want-to-sell/schemas.ts` (Zod) portando los mensajes de `AppUtils.getErrorEmail` y `getErrorDocumentNumber` del Angular (leerlos en `@core/utils`). Depende de T009.
- [X] T011 [P] Test en `features/want-to-sell/__tests__/use-want-to-sell-draft.test.ts`: `setPersonType`, `saveAssets`, `saveContact` y `reset`; persiste en `localStorage["wts_draft"]`; no persiste `recaptcha`; cada cambio actualiza `savedAt`; al hidratarse, un borrador con `savedAt` de hace 31 días se descarta y uno de hace 29 días se conserva (`vi.useFakeTimers`).
- [X] T012 Implementar `features/want-to-sell/stores/use-want-to-sell-draft.ts` (Zustand + `persist`, `partialize` sin `recaptcha`) con `hasHydrated` expuesto (research R3), `savedAt` en cada cambio, y vencimiento a los 30 días en `onRehydrateStorage`/`migrate` (`DRAFT_TTL_MS` en `constants.ts`, igual a la duración de la cookie). Depende de T011.
- [X] T013 [P] Test en `shared/components/__tests__/recaptcha.test.tsx` (mock de `next/script` y de `window.grecaptcha`):
  - al cargar, llama `grecaptcha.render(el, { sitekey, callback, "expired-callback" })` con la site key de la variable de entorno o la de producción por defecto;
  - `callback(token)` llama `onChange(token)` y `expired-callback` llama `onChange(null)`;
  - `ref.reset()` llama `grecaptcha.reset(widgetId)`.
- [X] T014 Implementar `shared/components/recaptcha.tsx` (`"use client"`, `forwardRef`/`useImperativeHandle`), con `api.js?render=explicit&hl=es` vía `next/script` (research R7). Depende de T013.
- [X] T015 [P] Crear `features/want-to-sell/index.ts` como único punto de entrada.

**Checkpoint**: tests de la base en verde.

---

## Phase 3: Historia 1 - Persona natural (P1) 🎯 MVP

**Objetivo**: completar los 3 pasos como persona natural y llegar a `/quiero-vender/gracias/1` (con el backend simulado).

### Tests ⚠️

- [X] T016 [P] [US1] Test de `features/want-to-sell/lib/submit-payload.ts` en `__tests__/submit-payload.test.ts`:
  - `buildSubmitPayload(draft, "tok")` con natural: `person_type "1"`, `interests` = ids marcados, `active_price` string de dígitos (`"USD 1,250"` → `"1250"`), `email` en minúsculas, `auction_qty: 1`, `terms_conditions: true`, `recaptcha: "tok"` y **sin** `business_*`.
  - `toNumber("USD 1,250")` → `"1250"`.
- [X] T017 [P] [US1] Test de `features/want-to-sell/lib/mock-backend.ts` en `__tests__/mock-backend.test.ts`: `rechazo@pasalaposta.test` → `{ status: 400, body: { email: [...] } }`; `error@pasalaposta.test` → `{ status: 500 }`; cualquier otro → `{ status: 201 }`.
- [X] T018 [P] [US1] Test de `features/want-to-sell/actions.ts` en `__tests__/actions.test.ts` (mocks de `next/headers` cookies, `@core/http-client` y `next/cache`):
  - `completeStep(1)` guarda la cookie `wts_progress=1` (httpOnly, `sameSite` lax, `path` `/quiero-vender`); con cookie `2`, `completeStep(1)` la deja en `2`.
  - `submitWantToSell`, con `WANT_TO_SELL_SUBMIT_MODE` sin definir:
    - **no** llama `httpClient.post`;
    - usa el simulado y devuelve `{ ok: true, personType: "1" }`;
    - borra la cookie.
  - Con `live`: llama `post("/want_to_sell/", payload)`.
  - Con datos inválidos: `{ ok: false, kind: "unknown" }` sin enviar.
  - `retryWantToSellContent` llama `updateTag("want-to-sell-content")`.
- [X] T019 [P] [US1] Test de `features/want-to-sell/components/wizard-stepper.tsx` en `__tests__/wizard-stepper.test.tsx`: título y subtítulo, 3 círculos; `currentIndex` marca el activo y los anteriores como completados (`aria-current="step"` en el actual).
- [X] T020 [P] [US1] Test de `person-type-step.tsx` en `__tests__/person-type-step.test.tsx` (mocks de `next/navigation` y `../actions`):
  - "Siguiente" está deshabilitado sin elegir.
  - Al elegir "Persona Natural" queda marcada (`aria-pressed` o `aria-checked`).
  - "Siguiente" guarda en el store, llama `completeStep(1)` y `router.push("/quiero-vender/paso/2")`.
  - Con el store hidratado con `"2"`, "Persona Jurídica" aparece preseleccionada.
- [X] T021 [P] [US1] Test de `assets-step.tsx` en `__tests__/assets-step.test.tsx`:
  - renderiza las casillas de `interests` y el campo "Valor estimado de los activos a subastar (USD)" con máscara;
  - el contador "N / 500 caracteres max.";
  - "Siguiente" con datos válidos → `saveAssets`, `completeStep(2)` y `push("/paso/3")`;
  - "Siguiente" inválido → errores y no navega;
  - "Anterior" → guarda parcial y `push("/paso/1")`.
- [X] T022 [P] [US1] Test de `contact-step.tsx` en `__tests__/contact-step.test.tsx` (mock de `@shared/components/recaptcha` que expone un botón "resolver" y `reset`):
  - Natural: los 6 campos, sin sección de empresa.
  - "Enviar datos" sin reCAPTCHA → error.
  - Con todo válido llama `submitWantToSell` una sola vez, aunque se haga doble clic, y muestra el indicador de carga.
  - `ok: true` → `reset()` del store y `push("/quiero-vender/gracias/1")`.
- [X] T023 [P] [US1] Test de `thanks.tsx` en `__tests__/thanks.test.tsx`: título y HTML de agradecimiento.

### Implementación

- [X] T024 [P] [US1] Implementar `lib/submit-payload.ts` (`buildSubmitPayload`, `toNumber`). Depende de T016.
- [X] T025 [P] [US1] Implementar `lib/mock-backend.ts`. Depende de T017.
- [X] T026 [US1] Implementar `features/want-to-sell/actions.ts` (`"use server"`): `completeStep`, `submitWantToSell` (validación Zod, live o simulado según `process.env.WANT_TO_SELL_SUBMIT_MODE === "live"`, `clearProgress` si se acepta) y `retryWantToSellContent` (contracts §3). Depende de T010, T018, T024 y T025.
- [X] T027 [P] [US1] Implementar `components/wizard-stepper.tsx`, portando `app-step-component` (medidas en T049). Depende de T019.
- [X] T028 [P] [US1] Implementar `components/step-form-layout.tsx` (`.steps-form`: header con título h2 y subtítulo, content y footer con botones píldora `btn-secondary` "Anterior" y `btn-primary` "Siguiente"/"Enviar datos").
- [X] T029 [P] [US1] Implementar `components/fields/outlined-field.tsx` (input/textarea con label flotante outline, error y hint), `fields/outlined-select.tsx` (sobre `@/components/ui/select`) y `fields/asset-checkbox-list.tsx`. Los estilos exactos se toman en T049. Depende de T002.
- [X] T030 [US1] Implementar `components/person-type-step.tsx` (`"use client"`), con los 2 SVG de Angular (`core/components/forms/person-type`) y tarjetas seleccionables accesibles. Depende de T012, T020, T026 y T028.
- [X] T031 [US1] Implementar `components/assets-step.tsx` (`"use client"`, RHF + `zodResolver(assetsSchema)`, `IMaskInput` para `activePrice`, contador). Depende de T010, T012, T021, T026, T028 y T029.
- [X] T032 [US1] Implementar `components/contact-step.tsx` (`"use client"`, RHF + `contactSchema(personType)`, `Recaptcha`, envío con `useTransition` y bloqueo de doble envío). Depende de T014, T022, T026, T028 y T029.
- [X] T033 [P] [US1] Implementar `components/thanks.tsx`, `components/want-to-sell-skeleton.tsx` y `components/want-to-sell-error.tsx` (`RetryButton` + `retryWantToSellContent`). Depende de T023 y T026.
- [X] T034 [US1] Crear las páginas (dependen de T008 y T030–T033):
  - `app/(public)/quiero-vender/page.tsx`, con `redirect("/quiero-vender/paso/1")`;
  - `app/(public)/quiero-vender/paso/[step]/page.tsx`: `WantToSellStepPage`, con `await params`; si `step` no es `"1"`, `"2"` o `"3"` llama `notFound()`, como segunda barrera por si el proxy no corre; `PageContainer`, `WizardStepper` y el paso según `step`; error o esqueleto según `SectionState`; `BannerCta variant="community"` al final (FR-016);
  - `paso/[step]/loading.tsx` (`WantToSellLoading`);
  - `app/(standalone)/quiero-vender/gracias/[type]/page.tsx`: `WantToSellThanksPage`, donde `"1"` usa `thanks.natural` y cualquier otro valor `thanks.legal` (research R10). Va en el grupo `(standalone)` porque en producción es independiente, sin header, footer ni widget de WhatsApp (plan.md).

**Checkpoint**: con el modo simulado, el flujo natural completo llega a `/gracias/1`.

---

## Phase 4: Historia 2 - Persona jurídica (P1)

- [X] T035 [P] [US2] Ampliar `__tests__/contact-step.test.tsx` y `__tests__/submit-payload.test.ts`:
  - Con `personType "2"` aparece la sección con `businessTitle` y `businessSubtitle`, y Razón social, RUC, Rubro y Dirección obligatorios.
  - El payload incluye `business_*`, con `business_area` como número.
  - `ok: true` → `push("/quiero-vender/gracias/2")`.
  - `businessAreas` vacío → error explícito en el paso 3 jurídico.
  - Cambio de tipo (spec Casos Límite): jurídica → paso 3 completo → "Anterior" hasta el paso 1 → natural → paso 3. Los campos de empresa **no** se ven ni se exigen, y el payload **no** incluye `business_*` aunque sigan en el borrador.
- [X] T036 [US2] Completar `contact-step.tsx` y `submit-payload.ts` para persona jurídica. Depende de T035.

---

## Phase 5: Historia 3 - Volver, retomar y guard de pasos (P2)

- [X] T037 [P] [US3] Test de `features/want-to-sell/lib/step-guard.ts` en `__tests__/step-guard.test.ts` con la tabla de `contracts` §4:
  - `abc`, `0`, `4` y `9` → `/paso/1`;
  - paso 2 con progreso 0 → `/paso/1`;
  - paso 3 con progreso 1 → `/paso/2`;
  - paso 3 con progreso 2 → `null` (pasa);
  - cookie inválida se trata como 0.
- [X] T038 [US3] Implementar `lib/step-guard.ts` (`resolveStepRedirect`, `parseProgress`). Depende de T037.
- [X] T039 [P] [US3] Test de `proxy.ts` en `__tests__/proxy.test.ts` (raíz, con `NextRequest` real). El archivo empieza con `// @vitest-environment node`, porque `NextRequest` necesita el `Request`/`Headers` de Node y el resto de la suite corre en jsdom: redirige según `resolveStepRedirect` leyendo la cookie `wts_progress`; `config.matcher` es `["/quiero-vender/paso/:step*"]`.
- [X] T040 [US3] Crear `proxy.ts` en la raíz (`export function proxy(request)` + `config.matcher`). Depende de T038 y T039.
- [X] T041 [P] [US3] Ampliar los tests de los pasos:
  - con el store hidratado, los campos se cargan desde el borrador (recargar);
  - "Anterior" conserva lo escrito en el paso actual;
  - el paso 3 sin `personType` en el store redirige a `/paso/1` (research R3).
- [X] T042 [US3] Completar la hidratación (`hasHydrated`) y el caso de desincronización en `assets-step.tsx` y `contact-step.tsx`. Depende de T041.

---

## Phase 6: Historia 4 - Errores (P2)

- [X] T043 [P] [US4] Test de `features/want-to-sell/lib/submit-errors.ts` (port de `AppUtils.showErrors`: `{ campo: [msg] | msg }` → el primer mensaje del primer campo), y ampliar `actions.test.ts`: un 400 del simulado → `{ kind: "validation", message }`; un 500 → `{ kind: "unknown" }`.
- [X] T044 [US4] Implementar `lib/submit-errors.ts` y completar `submitWantToSell`. Depende de T043.
- [X] T045 [P] [US4] Ampliar `contact-step.test.tsx`:
  - `validation` → `toast.error` (mock de `sonner`) con el mensaje, `recaptcha.reset()` y datos intactos;
  - `unknown` → `toast.error("Error al procesar datos")`;
  - al enviar con campos inválidos, el foco va al primer inválido (FR-013).
- [X] T046 [US4] Completar el manejo de errores y el scroll al primer inválido en `contact-step.tsx` y `assets-step.tsx`. Depende de T045.

---

## Phase 7: Historia 5 - SEO (P3)

- [X] T047 [P] [US5] Test en `app/(public)/quiero-vender/paso/[step]/__tests__/metadata.test.ts` de `generateMetadata({ params })`:
  - `"1"` → título "Quiero vender | Pasa La Posta", descripción de Angular, canónica `${SITE_URL}/quiero-vender/paso/1` y Open Graph;
  - `"2"` y `"3"` → `robots: { index: false, follow: false }`.

  Ampliar `app/__tests__/sitemap.test.ts` con `/quiero-vender/paso/1`.
- [X] T048 [US5] Implementar `generateMetadata` en `paso/[step]/page.tsx`, `metadata` noindex en `gracias/[type]/page.tsx` y la entrada del sitemap en `app/sitemap.ts`.

---

## Phase 8: Polish

- [X] T049 Paridad visual. Medir en vivo `https://www.pasalaposta.com/quiero-vender/paso/1`, `/2` y `/3` (natural y jurídica) a 1440, 1024 y 375px, **sin enviar nunca**. Incluye:
  - stepper, `.steps-form`, tarjetas de tipo de persona (activa e inactiva), casillas de bienes;
  - `mat-form-field outline` (alto, radio, borde, foco, label flotante, error, hint), select abierto;
  - botones y reCAPTCHA.

  Ajustar hasta 4px o menos (SC-005), con variantes arbitrarias. Leer el SCSS de `want-to-sell/index.component.scss`, `component/form/*/index.component.scss`, `core/components/forms/person-type/*.scss`, el stepper y los estilos globales `.steps-form` y `.list-types` del Angular.
- [X] T050 [P] E2E en `e2e/quiero-vender.spec.ts` (quickstart §4). Con `page.route("**/recaptcha/api.js*")` servir un stub que define `grecaptcha.render` llamando al callback con `"test-token"`. Casos: natural completo, jurídica, recargar/"Anterior", `rechazo@…` y `error@…`, y el guard por URL (paso 3 sin avance → paso 1).
- [X] T051 Correr `npm run lint` (cero warnings), `npx tsc --noEmit -p .`, `npx vitest run --coverage` (≥80% en `features/want-to-sell/**` y `proxy.ts`), `npx next build` y quickstart §3 con `curl`, con los redirects del proxy.
- [X] T052 Verificar que **nunca** se llamó a `POST https://api.pasalaposta.com/api/want_to_sell/` durante los tests: los unitarios, con `httpClient.post` mockeado y `mode` sin definir; el E2E, con un listener de requests del servidor o revisando que la respuesta viene del simulado. Anotar en el PR que producción necesita `WANT_TO_SELL_SUBMIT_MODE=live`.
- [X] T053 CLS del paso 3 para persona jurídica: `completeStep(1, personType)` guarda la cookie httpOnly `wts_person` (`1` | `2`, mismos atributos que `wts_progress`, se borra tras un envío aceptado) y `paso/[step]/page.tsx` la pasa como `personTypeHint` a `ContactStep`, cuyo placeholder reserva la sección de empresa. Delta SSR → hidratado: 352–414px → 0px (1440, 1024, 768 y 375).

---

## Dependencies & Execution Order

- **Setup (T001–T004)** → **Foundational (T005–T015)** → historias.
- **US1 (T016–T034)**: es el MVP. Las demás historias extienden sus archivos.
- **US2 (T035–T036)**: depende de US1 (`contact-step`, `submit-payload`).
- **US3 (T037–T042)**: `step-guard` y `proxy` son independientes (se
  pueden hacer en paralelo con US1); la hidratación depende de US1.
- **US4 (T043–T046)**: depende de US1.
- **US5 (T047, T048)**: depende de T034.
- **Polish (T049, T050–T053)**: al final.

## Parallel Example

```text
# Foundational:
T007 client test | T009 schemas test | T011 store test | T013 recaptcha test | T005 | T006 | T015

# Tests de US1 juntos:
T016 | T017 | T018 | T019 | T020 | T021 | T022 | T023

# En paralelo con US1:
T037 step-guard test → T038 → T039 → T040 (proxy)
```

## Implementation Strategy

1. MVP: Setup, Foundational y US1, con el flujo natural con envío simulado.
2. US2 (jurídica) y US3 (guard y retomar).
3. US4 (errores) y US5 (SEO).
4. Polish: paridad (la tarea más larga), E2E y gates.
