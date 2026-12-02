---

description: "Task list for 006-contacto"
---

# Tasks: Página "Contacto"

**Input**: Documentos de diseño en `specs/006-contacto/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md,
contracts/contact-api.md, quickstart.md

**Tests**: son OBLIGATORIOS (Principio VII, Strict TDD). Los tests se
escriben primero y deben FALLAR antes de implementar. En los movimientos a
`shared/`, el test se mueve (o se escribe) primero apuntando al nuevo path, y
falla hasta mover el módulo.

**Convenciones heredadas**:
- La paridad se compara contra producción.
- El navegador nunca llama a `api.pasalaposta.com`.
- Las rutas van en español; los identificadores, en inglés.
- Se instala con `npm` (esta feature no agrega dependencias).
- Se usan variantes arbitrarias `min-[768|992|1200px]:`, nunca mezcladas
  con `md:`, `lg:` o `xl:`.
- En los tests que importan código con `server-only`, agregar
  `vi.mock("server-only", () => ({}))`.
- Next 16 tiene cambios incompatibles: antes de escribir páginas, acciones o
  imágenes, leer las guías de `node_modules/next/dist/docs/` que lista
  `plan.md` (Technical Context).
- `proxy.ts` **no** se toca: `/contacto/gracias` no tiene guard (paridad,
  research R9).

**⚠️ Seguridad de datos**: ninguna tarea envía un mensaje real. El modo por
defecto de `CONTACT_SUBMIT_MODE` es simulado, y la paridad en producción
aborta cualquier `POST /contacts/`.

## Formato: `[ID] [P?] [Story] Descripción`

---

## Phase 1: Setup

- [X] T001 [P] En `vitest.config.ts`, agregar `"features/contact/**/*.{ts,tsx}"` a `coverage.include` y `"features/contact/index.ts"` a `coverage.exclude`.
- [X] T002 [P] Agregar `CONTACT_SUBMIT_MODE` a la tabla "Variables de Entorno" de `.specify/memory/constitution.md` ("`live` solo en producción: el formulario de contacto envía a la API real. Vacío u otro valor: backend simulado (`006-contacto`)") y `CONTACT_SUBMIT_MODE=` vacía a `.env.local`, con un comentario igual al de `WANT_TO_SELL_SUBMIT_MODE`.
- [X] T003 Línea base de "Quiero vender" antes del refactor: `npx vitest run features/want-to-sell shared` en verde; anotar el número de tests para compararlo en T015.

---

## Phase 2: Foundational (bloqueante)

**Objetivo**: promover a `shared/` lo que usan las dos features (research R2)
sin cambiar "Quiero vender", y crear la base de `features/contact`.

### Promoción a `shared/`

- [X] T004 [P] Test en `shared/lib/__tests__/form-rules.test.ts`:
  - `ERROR_REQUIRED === "(*) Campo requerido."`, `ERROR_REQUIRED_SHORT === "(*) Campo requerido"`, `ERROR_ONLY_NUMBERS === "(*) Solo números"`, `ERROR_INVALID_EMAIL === "(*) No es un correo válido"`, `ERROR_SUBMIT_UNKNOWN === "Error al procesar datos"`;
  - `EMAIL_PATTERN` acepta `ana@pasalaposta.test` y rechaza `ana@`, `ana@x` y `a b@x.com`;
  - `DOCUMENT_NUMBER_PATTERN` (`/^-?[\d.]+(?:e-?\d+)?$/`) acepta `45678912`, `1.5`, `-12` y `1e5`, y rechaza `abc` y `12a`;
  - `DIGITS_ONLY` acepta `987654321` y rechaza `98-76` y `1e5`.
- [X] T005 Crear `shared/lib/form-rules.ts` moviendo los `ERROR_*` de `features/want-to-sell/constants.ts` y `EMAIL_PATTERN`, `DOCUMENT_NUMBER_PATTERN` y `DIGITS_ONLY` de `features/want-to-sell/schemas.ts`, sin cambiar sus valores. Actualizar los imports en `features/want-to-sell/{constants,schemas}.ts`, `components/contact-step.tsx`, `components/assets-step.tsx` y `components/fields/outlined-field.tsx` (los que usen esas constantes). Depende de T004.
- [X] T006 [P] Mover `features/want-to-sell/__tests__/submit-errors.test.ts` a `shared/lib/__tests__/submit-errors.test.ts` (import `../submit-errors`), verlo fallar, y mover `features/want-to-sell/lib/submit-errors.ts` a `shared/lib/submit-errors.ts` sin cambios. Actualizar `features/want-to-sell/actions.ts` a `@shared/lib/submit-errors`.
- [X] T007 [P] Test en `shared/lib/__tests__/focus-first-invalid.test.ts`: con dos campos `aria-invalid="true"`, enfoca el primero en orden del DOM y devuelve `true`; llama `scrollIntoView({ block: "center", behavior: "smooth" })` si existe; devuelve `false` con `null` o sin campos inválidos.
- [X] T008 Mover `features/want-to-sell/lib/focus-first-invalid.ts` a `shared/lib/focus-first-invalid.ts` sin cambios y actualizar `components/contact-step.tsx` y `components/assets-step.tsx` de "Quiero vender" a `@shared/lib/focus-first-invalid`. Depende de T007.
- [X] T009 [P] Crear `shared/types/option.ts` con `export interface Option { id: number; name: string }`, quitarlo de `features/want-to-sell/types.ts` y re-exportarlo ahí (`export type { Option } from "@shared/types/option"`) para no tocar sus consumidores internos.
- [X] T010 [P] Tests de campos en `shared/components/__tests__/`:
  - `outlined-select.test.tsx`: mover el bloque `describe("OutlinedSelect")` de `features/want-to-sell/__tests__/fields.test.tsx` (import `@shared/components/fields/outlined-select`); el bloque `WantToSellSkeleton` se queda en `fields.test.tsx`;
  - `outlined-field.test.tsx` (nuevo): `OutlinedInput` asocia label e `id`; con `error` pone `aria-invalid="true"`, `aria-describedby` al id del error y muestra el texto; con `hint` lo muestra; pasa `maxLength` al input; `OutlinedTextarea` hace lo mismo con un `textarea`.
- [X] T011 Mover `features/want-to-sell/components/fields/outlined-field.tsx` y `outlined-select.tsx` a `shared/components/fields/` sin cambiar estilos (en `outlined-select`, `Option` desde `@shared/types/option`). Actualizar `features/want-to-sell/components/{assets-step,contact-step}.tsx` y `fields/asset-checkbox-list.tsx` (si importa algo de `outlined-field`). `asset-checkbox-list.tsx` se queda en la feature. Depende de T005, T009 y T010.
- [X] T012 [P] Mover `features/want-to-sell/__tests__/thanks.test.tsx` a `shared/components/__tests__/thanks.test.tsx` (import `../thanks`) y ampliarlo: con `socials={<span>redes</span>}` el slot se pinta dentro del contenedor oculto bajo 992px (`hidden min-[992px]:flex`); sin `socials`, igual se ve "Visítanos".
- [X] T013 Mover `features/want-to-sell/components/thanks.tsx` a `shared/components/thanks.tsx`: quitar el import de `@features/layout` y agregar la prop `socials?: ReactNode`, renderizada en un contenedor con `hidden min-[992px]:flex` (hoy esa clase va en `<SocialNetworks>`). Quitar `Thanks` de `features/want-to-sell/index.ts` y actualizar `app/(standalone)/quiero-vender/gracias/[type]/page.tsx` para importar `Thanks` de `@shared/components/thanks` y pasarle `socials={<SocialNetworks />}` (de `@features/layout`). Depende de T012.
- [X] T014 Verificar que `shared/` no importa de `features/`: `rg -n "@features" shared` sin resultados.
- [X] T015 Regresión de "Quiero vender" tras el refactor (checkpoint del refactor): `npx vitest run features/want-to-sell shared` con el mismo número de tests que T003 (más los nuevos de `shared/`) en verde, `npm run lint` sin warnings y `npx tsc --noEmit -p .`. Depende de T005–T014.

### Base de `features/contact`

- [X] T016 [P] Crear `features/contact/constants.ts`:
  - `CONTACT_CONTENT_TAG = "contact-content"` y `REVALIDATE_SECONDS = 3600`;
  - `CONTACT_PATH = "/contacto"` y `CONTACT_THANKS_PATH = "/contacto/gracias"`;
  - `DOCUMENT_TYPE_OPTIONS: Option[] = [{ id: 1, name: "DNI" }, { id: 3, name: "Pasaporte" }, { id: 4, name: "Carnet de extranjería" }, { id: 5, name: "Otros" }]` (en ese orden; "Otros", no "Otro");
  - `NAME_MAX_LENGTH = 150`, `DOCUMENT_NUMBER_MAX_LENGTH = 20`, `EMAIL_MAX_LENGTH = 150`, `PHONE_MAX_LENGTH = 150`, `MESSAGE_MAX_LENGTH = 500`;
  - `MOCK_REJECT_EMAIL = "rechazo@pasalaposta.test"`, `MOCK_ERROR_EMAIL = "error@pasalaposta.test"` y `MOCK_REJECT_MESSAGE = "Introduzca una dirección de correo electrónico válida."`.
- [X] T017 [P] Crear `features/contact/types.ts` según `data-model.md`: `ContactContent` (`titleHtml`, `subtitleHtml`, `image`, `thanks: { title; descriptionHtml }`), `ContactFormValues` (inferido del esquema), `ContactSubmitInput` y `ContactSubmitResult` (`{ ok: true } | { ok: false; kind: "validation" | "unauthorized"; message: string } | { ok: false; kind: "unknown" }`).
- [X] T018 [P] Test en `features/contact/__tests__/client.test.ts`, mockeando `@core/http-client`, con el payload real de `contracts/contact-api.md` §1:
  - llama `get("/contact-page/1/", { next: { revalidate: 3600, tags: ["contact-content"] } })`;
  - mapea `titleHtml`, `subtitleHtml` (desde `sub_title`), `image`, `thanks.title` y `thanks.descriptionHtml` limpio (sin `<script>`, conserva `&reg;`/`®`);
  - `""` o ausente → `null` (y `descriptionHtml` → `""`);
  - da `error` si falla el HTTP o si el cuerpo no es objeto (`null`, array, string);
  - ignora `page_title` y `register`.
- [X] T019 Implementar `features/contact/client.ts` con `fetchContactContent(): Promise<SectionState<ContactContent>>` y la interfaz privada `RawContactContent`. Nunca lanza. Depende de T016, T017 y T018.
- [X] T020 [P] Test en `features/contact/__tests__/schemas.test.ts` de `contactFormSchema` (valores iniciales = strings vacíos y `documentType: null`):
  - todo vacío → `name`, `lastName`, `documentType`, `phone`, `message` y `recaptcha` con "(*) Campo requerido." y `documentNumber` y `email` con "(*) Campo requerido";
  - solo espacios cuenta como vacío;
  - `email` "ana@" → "(*) No es un correo válido"; `documentNumber` "12a" → "(*) Solo números" y "1e5" válido; `phone` "98-76" → "(*) Solo números";
  - `documentType` fuera de `1, 3, 4, 5` → inválido;
  - longitudes: `name`/`lastName`/`email` de 151, `documentNumber` de 21, `phone` de 151 y `message` de 501 → inválidos; en el límite, válidos;
  - un formulario completo y válido pasa.
- [X] T021 Implementar `features/contact/schemas.ts` con los mensajes y patrones de `@shared/lib/form-rules` y los máximos de `constants.ts` (research R5). Depende de T005, T016 y T020.
- [X] T022 [P] Crear `features/contact/index.ts` como único punto de entrada (irá exportando `fetchContactContent`, `ContactSection`, `ContactSkeleton`, `ContactError` y los tipos públicos).

**Checkpoint**: "Quiero vender" en verde con `shared/`; base de contacto en verde.

---

## Phase 3: Historia 1 - Enviar un mensaje de contacto (P1) 🎯 MVP

**Objetivo**: completar el formulario y llegar a `/contacto/gracias` con el
backend simulado.

**Prueba independiente**: con `CONTACT_SUBMIT_MODE` sin definir, enviar un
formulario válido y ver "¡GRACIAS!" en `/contacto/gracias`.

### Tests ⚠️

- [X] T023 [P] [US1] Test de `features/contact/lib/submit-payload.ts` en `__tests__/submit-payload.test.ts`: `buildContactPayload(values)` devuelve exactamente las 8 claves de `contracts` §2 — `document_type` como string (`1` → `"1"`), `email` en minúsculas, `phone` como string, `last_name` desde `lastName` y `recaptcha` tal cual — y nada más.
- [X] T024 [P] [US1] Test de `features/contact/lib/mock-backend.ts` en `__tests__/mock-backend.test.ts`: `rechazo@pasalaposta.test` → `{ status: 400, body: { email: ["Introduzca una dirección de correo electrónico válida."] } }`; `error@pasalaposta.test` → `{ status: 500 }`; cualquier otro → `{ status: 201, body: {} }`.
- [X] T025 [P] [US1] Test de `features/contact/actions.ts` en `__tests__/actions.test.ts` (mocks de `server-only`, `@core/http-client` y `next/cache`):
  - con `CONTACT_SUBMIT_MODE` sin definir (y con `"mock"`): **no** llama `httpClient.post`, usa el simulado y devuelve `{ ok: true }`;
  - con `"live"`: llama `post("/contacts/", payload, { cache: "no-store" })` con el payload de `buildContactPayload` y devuelve `{ ok: true }` si el resultado es ok;
  - con datos inválidos: `{ ok: false, kind: "unknown" }` sin enviar (ni simulado ni live);
  - `retryContactContent` llama `updateTag("contact-content")`.
- [X] T026 [P] [US1] Test de `features/contact/components/contact-form.tsx` en `__tests__/contact-form.test.tsx` (mocks de `next/navigation`, `../actions`, `sonner` y `@shared/components/recaptcha` con un botón "resolver" que llama `onChange("tok")` y un `reset` espiable):
  - renderiza, en orden, "Nombres", "Apellidos completos", "Tipo de documento", "Número de documento", "Correo electrónico", "Teléfono" y "Mensaje", sin `placeholder`, y el botón "Enviar datos";
  - `maxLength`: 150 en nombres, apellidos, correo y teléfono; 20 en documento; 500 en mensaje;
  - el select ofrece "DNI", "Pasaporte", "Carnet de extranjería" y "Otros", en ese orden;
  - el contador muestra "0 / 500 caracteres max." y "4 / 500 caracteres max." tras escribir "Hola";
  - escribir "Ana@PasaLaPosta.TEST" deja "ana@pasalaposta.test";
  - con todo válido y el reCAPTCHA resuelto, "Enviar datos" (doble clic) llama `submitContact` **una** vez con los valores; mientras está pendiente se ve "Procesando...", el formulario tiene `aria-busy="true"`, el botón está deshabilitado y sigue diciendo "Enviar datos";
  - `{ ok: true }` → `router.push("/contacto/gracias")`.
- [X] T027 [P] [US1] Test de `features/contact/components/contact-section.tsx` en `__tests__/contact-section.test.tsx` (con `ContactForm` real y los mismos mocks): con `SectionState` `success` renderiza un `h1` con el título (HTML limpio), el subtítulo, la imagen (`alt=""`, `src` con `Imagen-45.jpg`) y el formulario; con `image: null` no hay `img`; con `titleHtml: null` no hay `h1`.

### Implementación

- [X] T028 [P] [US1] Implementar `features/contact/lib/submit-payload.ts` (`buildContactPayload`, tipo `ContactPayload`). Depende de T017 y T023.
- [X] T029 [P] [US1] Implementar `features/contact/lib/mock-backend.ts` (`mockSubmitContact`, determinista, sin verificar el token). Depende de T016 y T024.
- [X] T030 [US1] Implementar `features/contact/actions.ts` (`"use server"`): `submitContact` (validación con `contactFormSchema`, live solo si `process.env.CONTACT_SUBMIT_MODE === "live"`, si no simulado; 2xx → `{ ok: true }`, cualquier otro caso → `{ ok: false, kind: "unknown" }` por ahora) y `retryContactContent` (contracts §3). Leer `node_modules/next/dist/docs/01-app/02-guides/server-actions.md` y `.../04-functions/updateTag.md`. Depende de T021, T025, T028 y T029.
- [X] T031 [US1] Implementar `features/contact/components/contact-form.tsx` (`"use client"`, RHF + `zodResolver(contactFormSchema)`, `mode: "onTouched"`): filas `name|lastName`, `documentType|documentNumber`, `email|phone`, `message` a ancho completo con hint del contador, `Recaptcha` con su error, y acciones; ids `contact-*`; `OutlinedInput`/`OutlinedSelect`/`OutlinedTextarea` de `@shared/components/fields`; `autoComplete` `given-name`/`family-name`/`email`/`tel`; `email` en minúsculas en `onChange`; teléfono `type="tel"` + `inputMode="numeric"`; envío con `useTransition` + ref anti doble envío y la capa "Procesando..." (`rgba(255,255,255,.8)`, radio 5px, `z-[201]`, spinner, `aria-live="polite"`); `{ ok: true }` → `router.push(CONTACT_THANKS_PATH)` (research R5, R10). Depende de T011, T021, T026 y T030.
- [X] T032 [US1] Implementar `features/contact/components/contact-section.tsx` (Server Component, `.section-contact` de research R13): `next/image` con `alt=""`, `loading="eager"` y `fetchPriority="high"` (leer `node_modules/next/dist/docs/01-app/03-api-reference/02-components/image.md`: `priority` está deprecado), `h1` con `dangerouslySetInnerHTML` del título limpio, `RichText` para el subtítulo y `ContactForm`; la columna de imagen se omite si `image` es `null`. Exportarla en `index.ts`. Depende de T027 y T031.
- [X] T033 [US1] Crear `app/(public)/contacto/page.tsx` (`ContactPage`, Server Component): `fetchContactContent()`, `PageContainer` + `ContactSection` y `BannerCta variant="community"` al final (FR-016). Depende de T019 y T032.
- [X] T034 [US1] Crear `app/(standalone)/contacto/gracias/page.tsx` (`ContactThanksPage`): `fetchContactContent()` y `<Thanks title={thanks.title} descriptionHtml={thanks.descriptionHtml} socials={<SocialNetworks />} />` dentro de `<main className="flex-1">`, igual que la de "Quiero vender"; sin guard (research R9). Depende de T013 y T019.

**Checkpoint**: con el modo simulado, un envío válido llega a `/contacto/gracias`.

---

## Phase 4: Historia 2 - Errores de validación y de envío (P2)

**Objetivo**: mensajes exactos de producción, foco al primer inválido y
alertas ante rechazos.

**Prueba independiente**: enviar vacío (8 mensajes, foco en "Nombres") y con
`rechazo@…`/`error@…`.

- [X] T035 [P] [US2] Ampliar `features/contact/__tests__/actions.test.ts`:
  - simulado `rechazo@…` → `{ ok: false, kind: "validation", message: "Introduzca una dirección de correo electrónico válida." }`;
  - simulado `error@…` → `{ ok: false, kind: "unknown" }`;
  - live con `httpClient.post` → `{ ok: false, error: { status: 400, body: { name: ["x"] } } }` → `validation` con `"x"`; 400 con cuerpo ilegible → `unknown`;
  - live 401 con `body: { message: "Sesión expirada" }` → `{ kind: "unauthorized", message: "Sesión expirada" }`; 401 sin `message` → `unknown`;
  - live 500 o `reason: "network"` → `unknown`.
- [X] T036 [US2] Completar el mapeo de respuestas en `features/contact/actions.ts` con `firstErrorMessage` de `@shared/lib/submit-errors` (research R8). Depende de T006 y T035.
- [X] T037 [P] [US2] Ampliar `features/contact/__tests__/contact-form.test.tsx`:
  - "Enviar datos" con todo vacío **no** llama `submitContact`, muestra en orden del DOM exactamente `["(*) Campo requerido.", "(*) Campo requerido.", "(*) Campo requerido.", "(*) Campo requerido", "(*) Campo requerido", "(*) Campo requerido.", "(*) Campo requerido.", "(*) Campo requerido."]` (contracts §4) y el foco queda en "Nombres";
  - correo inválido → "(*) No es un correo válido"; documento "12a" y teléfono "98-76" → "(*) Solo números";
  - un campo tocado y vaciado muestra su error sin enviar (`onTouched`);
  - reCAPTCHA resuelto y luego vencido (el mock llama `onChange(null)`) → al enviar, "(*) Campo requerido." bajo el reCAPTCHA y no se llama `submitContact`;
  - `validation` y `unauthorized` → `toast.error(message)`; `unknown` → `toast.error("Error al procesar datos")`; en los tres, `reset()` del reCAPTCHA, el reCAPTCHA vuelve a ser obligatorio, los demás valores siguen cargados y el botón dice "Enviar datos".
- [X] T038 [US2] Completar `features/contact/components/contact-form.tsx`: `onInvalid` → `focusFirstInvalid(formRef.current)` de `@shared/lib/focus-first-invalid`; manejo de `ContactSubmitResult` con `toast.error`, `recaptchaRef.current?.reset()` y `setValue("recaptcha", "")`. Depende de T008, T036 y T037.

---

## Phase 5: Historia 3 - Contenido y estados de la página (P2)

**Objetivo**: esqueletos mientras carga y error con reintento sin bloquear el
formulario.

**Prueba independiente**: renderizar la sección con `SectionState` `error` y
la ruta en carga.

- [X] T039 [P] [US3] Tests en `features/contact/__tests__/`:
  - `contact-error.test.tsx`: muestra el mensaje de error y un botón de reintento que llama `retryContactContent` (mock de `../actions`);
  - `contact-skeleton.test.tsx`: renderiza el esqueleto de imagen, 2 líneas de título y 3 de subtítulo (`data-slot="skeleton"`);
  - ampliar `contact-section.test.tsx`: con `status: "error"` muestra `ContactError` en lugar de la cabecera, **no** muestra imagen y **sí** muestra el formulario con "Enviar datos";
  - `app/(standalone)/contacto/gracias/__tests__/page.test.tsx` (mock de `fetchContactContent` en `@features/contact`): con `success` renderiza "¡GRACIAS!", el texto de agradecimiento y "REGRESAR A INICIO"; con `error` renderiza `ContactError` (US3 escenario 4).
- [X] T040 [P] [US3] Implementar `features/contact/components/contact-error.tsx` (`RetryButton` + `retryContactContent`, como `want-to-sell-error.tsx`) y `contact-skeleton.tsx` (imagen 400×400 en escritorio y 100%×200 en móvil, radio 16; título 2×20px; subtítulo 3×15px; research R13). Exportarlos en `index.ts`. Depende de T030 y T039.
- [X] T041 [US3] Completar la rama de error en `contact-section.tsx` (research R4), crear `app/(public)/contacto/loading.tsx` (`ContactLoading`: `ContactSkeleton` en el layout de la sección) y la rama de error de `ContactThanksPage` (`ContactError` dentro de `<main className="mx-auto w-full max-w-[660px] px-4">`, como la de "Quiero vender"). Leer `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/loading.md`. Depende de T033, T034 y T040.

---

## Phase 6: Historia 4 - SEO (P3)

- [X] T042 [P] [US4] Tests de metadata:
  - `app/(public)/contacto/__tests__/metadata.test.ts`: `metadata.title === "Contacto | Pasa La Posta"`, `description === "Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc."`, `alternates.canonical === \`${SITE_URL}/contacto\`` y `openGraph` con ese `title`, `description`, `url`, `locale: "es_ES"` y `type: "website"`;
  - `app/(standalone)/contacto/gracias/__tests__/metadata.test.ts`: título "Contacto | Pasa La Posta" y `robots: { index: false, follow: false }`;
  - ampliar `app/__tests__/sitemap.test.ts`: incluye `${SITE_URL}/contacto` y no incluye `/contacto/gracias`.
- [X] T043 [US4] Implementar `export const metadata` en `app/(public)/contacto/page.tsx` y `app/(standalone)/contacto/gracias/page.tsx` y la entrada `/contacto` (`changeFrequency: "monthly"`, `priority: 0.5`) en `app/sitemap.ts` (research R12). Leer `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-metadata.md` y `.../01-metadata/sitemap.md`. Depende de T033, T034 y T042.

---

## Phase 7: Polish

- [X] T044 Paridad visual (T-parity). Medir en vivo `https://www.pasalaposta.com/contacto` y `/contacto/gracias` contra `http://localhost:3100` a **1440, 1024, 768 y 375px**, **sin enviar nunca**: antes de interactuar, `page.route("**/api/contacts/**", r => r.request().method() === "GET" ? r.continue() : r.abort())` (quickstart §5). Estados: inicial, errores tras "Enviar datos" vacío, select abierto, foco en un campo, capa "Procesando..." (solo en local). Bloques: sección (padding, gap, alineación), imagen (aspecto, radio, alto máx), título, subtítulo, filas y gaps de campos, outline/label/error/hint, contador, reCAPTCHA, botón (tamaño, alineación), banner, y la página de gracias. Ajustar hasta 4px o menos (SC-005) con variantes arbitrarias; referencia: `index.component.scss` y `components/form/contact/index.component.scss` del Angular y los computados del relevamiento.
- [X] T045 [P] E2E en `e2e/contacto.spec.ts` (quickstart §4), con el stub de reCAPTCHA de `e2e/quiero-vender.spec.ts` (`page.route("**/recaptcha/api.js*")` → `options.callback("test-token")`) y un listener que falla si el navegador pide `api.pasalaposta.com` o `/contacts/`. Casos: envío válido → `/contacto/gracias` con "¡GRACIAS!"; vacío → 8 mensajes exactos y foco en "Nombres"; formatos y minúsculas; contador; `rechazo@pasalaposta.test` → toast "Introduzca una dirección de correo electrónico válida." con datos intactos; `error@pasalaposta.test` → toast "Error al procesar datos"; `/contacto/gracias` directa sin `header`/`footer`/widget; desde `/`, el ítem "Corporativo" del menú lleva a `/contacto` (FR-001); en `/contacto` se ve el banner de comunidad de WhatsApp (FR-016).
- [X] T046 Regresión final de "Quiero vender": `npx vitest run features/want-to-sell shared` y `PLAYWRIGHT_BASE_URL=http://localhost:3100 npx playwright test e2e/quiero-vender.spec.ts --workers=1` en verde, y comparación visual rápida de `/quiero-vender/paso/3` y `/quiero-vender/gracias/1` a 1440 y 375 contra antes del refactor (sin diferencias) (SC-007).
- [X] T047 Gates: `npm run lint` (cero warnings), `npx tsc --noEmit -p .`, `npx vitest run --coverage` (≥80% statements/branches/functions/lines en `features/contact/**`, y sin bajar de 80% en `shared/**` ni `features/want-to-sell/**`), `npx next build` (`/contacto` y `/contacto/gracias` estáticas con ISR) y quickstart §3 con `curl` (título, canónica, `og:url`, `noindex`, sitemap, gracias sin chrome). Confirmar que `proxy.ts` no cambió y su `matcher` no cubre `/contacto`.
- [X] T048 Verificar que **nunca** se llamó a `POST https://api.pasalaposta.com/api/contacts/`: unitarios con `httpClient.post` mockeado y `CONTACT_SUBMIT_MODE` sin definir salvo en los casos `live` mockeados; E2E con el modo sin definir (el simulado acepta `test-token` y responde el mensaje fijo de `rechazo@…`) y el listener de T045; paridad con el `page.route` que aborta los POST de T044. Anotar en el PR (quickstart "Notas para el PR") que producción necesita `CONTACT_SUBMIT_MODE=live` y que preview/staging la dejan sin definir.

---

## Dependencies & Execution Order

- **Setup (T001–T003)** → **Foundational (T004–T022)** → historias.
  - Dentro de Foundational, el refactor (T004–T014) cierra con la regresión
    T015 antes de usar `shared/` desde contacto.
- **US1 (T023–T034)**: MVP. Depende de Foundational.
- **US2 (T035–T038)**: extiende `actions.ts` y `contact-form.tsx` de US1.
- **US3 (T039–T041)**: extiende `contact-section.tsx` y las páginas de US1;
  `contact-error`/`contact-skeleton` se pueden hacer en paralelo con US2.
- **US4 (T042–T043)**: depende de las páginas (T033, T034); independiente
  de US2/US3.
- **Polish (T044–T048)**: al final; T045 y T046 necesitan el build en 3100.

## Parallel Example

```text
# Foundational (tests y módulos independientes):
T004 form-rules test | T006 submit-errors | T007 focus test | T009 Option | T010 fields tests | T012 thanks test | T016 | T017 | T018 | T020 | T022

# Tests de US1 juntos:
T023 | T024 | T025 | T026 | T027

# Después de US1, en paralelo:
US2 (T035 → T036, T037 → T038) | US3 (T039 → T040 → T041) | US4 (T042 → T043)
```

## Implementation Strategy

1. Refactor a `shared/` con "Quiero vender" en verde (T003 → T015).
2. MVP: base de contacto y US1 (envío simulado hasta la página de gracias).
3. US2 (errores) y US3 (estados de contenido), en paralelo.
4. US4 (SEO).
5. Polish: paridad (la tarea más larga), E2E, regresión final y gates.

---

## Analyze remediation (2026-09-23)

`/speckit-analyze` se corrió sobre spec, plan y tasks; como el usuario
delegó las decisiones, se aplicaron todas las remediaciones. Re-análisis:
0 CRITICAL, 0 HIGH; 19/19 FR y 7/7 SC con tareas (SC-001 es una métrica de
resultado y se valida en el E2E, no con una tarea propia).

| ID | Severidad | Hallazgo | Remediación aplicada |
|---|---|---|---|
| F1 | HIGH | spec US2-1 decía "en este orden" pero agrupaba los mensajes por puntuación, no por orden de campos (criterio no testeable) | spec: lista explícita en el orden del DOM, igual a `contracts` §4 y a T037 |
| D1 | HIGH | Bitácora #7 de la constitución fija `react-google-recaptcha`; el plan reutiliza el wrapper propio de `005` sin justificarlo | plan: fila en Complexity Tracking + follow-up de enmienda PATCH fuera de esta feature; re-check actualizado |
| E1 | MEDIUM | FR-001 (enlaces existentes a `/contacto`) sin verificación | T045: navegación desde "Corporativo" |
| E2 | MEDIUM | US3-4 (error en `/contacto/gracias`) sin test | T039: test de la página de gracias (éxito y error) |
| E3 | MEDIUM | Caso límite "reCAPTCHA vencido" sin test | T037: caso de vencimiento |
| F2 | MEDIUM | Deriva de nombres: research R3 `title`/`subtitle` vs data-model `titleHtml`/`subtitleHtml` | research R3 alineado a `titleHtml`/`subtitleHtml` |
| F3 | LOW | La regresión del refactor (ex-T016) estaba después de la primera tarea de contacto y bajo su encabezado | IDs T015/T016 intercambiados y dependencias renumeradas; la regresión cierra el bloque del refactor |
| D2 | LOW | Principio IV (403 → invalidación de sesión) no mencionado | research R8: 403 → `unknown`, sin sesión que invalidar; queda para `core/auth` |
| E4 | LOW | FR-016 (banner) solo implícito en T033 | T045: el E2E comprueba el banner |


---

## Implementation notes (T001–T034, 2026-09-23)

Decisions taken during `/speckit-implement` (the user delegated them):

- **Regression counts**: T003 baseline `features/want-to-sell shared` = 125
  tests / 21 files; T015 = 138 / 25 (125 + 13 new `shared/` tests:
  form-rules 4, focus-first-invalid 3, outlined-field 4, thanks +2).
  `e2e/quiero-vender.spec.ts` 6/6 against the build on port 3100.
- **T042/T043 done early**: the MVP's curl check (title, canonical,
  `noindex`) needs the metadata, so both were implemented with their tests
  (failing first) right after US1.
- **`ContactForm` takes a `header` slot**: `ContactSection` passes the
  CMS title/subtitle so the "Procesando..." layer covers them too, as
  Angular's `.contact__mask` covers the whole `app-contact-form`.
- **Payload from parsed values**: `submitContact` builds the payload from
  `contactFormSchema`'s output (already trimmed); `buildContactPayload`
  copies it as-is and only lowercases the email.
- **"Sin placeholder"**: the shared outlined fields keep their blank `" "`
  placeholder (the floating label relies on `:placeholder-shown`); the test
  asserts that no visible placeholder text exists.
- **Image size**: `next/image` gets production's natural size (544×641) so
  the desktop image column is 544px wide, as measured in production.
- **Subtitle line height**: `RichText` gets `min-[992px]:leading-[21px]`
  (Angular's `body-large` is 14px/21px; `RichText` defaults to `normal`).
- **Deferred to their tasks**: failure mapping (T036), toasts, reCAPTCHA
  reset and focus-first-invalid (T038) and the error/loading branches
  (T041). Until then a failed submit just re-enables the form, and
  `/contacto/gracias` without CMS content renders `Thanks` without copy.

## Implementation notes (T035–T041, 2026-09-23)

- **Counts**: 386 → 412 tests (84 files); `tsc`, `lint` (0 warnings) and
  `next build` clean. Every new test failed first for the expected reason;
  those that passed at once (touched-field error, invalid email/"Solo
  números", expired reCAPTCHA, 401/403/500 → `unknown`) were proven by
  temporary mutations (`mode: "onSubmit"`, ignoring the expiry, `401`/`400`
  widened to `>=`), then restored.
- **R8 mapping** (`actions.ts` `toFailure`): 400 → `firstErrorMessage`,
  401 → the body's `message` (empty or missing → `unknown`), everything else
  → `unknown`.
- **Focus after submit**: the 005 idiom (`useEffect` on `submitCount` +
  `focusFirstInvalid`) instead of calling it in `onInvalid` as T038 worded
  it: in `onInvalid` the `aria-invalid` attributes aren't rendered yet. When
  only the reCAPTCHA is missing its box is scrolled into view (as 005).
- **After a failed submit**: `recaptchaRef.reset()` **and**
  `setValue("recaptcha", "")` (the real widget's `reset` already reports
  `null`; the explicit `setValue` keeps the rule independent of the widget),
  then `toast.error(message | "Error al procesar datos")`; the other values
  stay and the button stays "Enviar datos".
- **`/contacto/gracias` without content**: renders `ContactError` inside
  `<main className="mx-auto w-full max-w-[660px] px-4">` (research R4, same
  as "Quiero vender"), replacing the earlier copy-less `Thanks` fallback.
- **Error copy**: "No pudimos cargar la información de Contacto en este
  momento." (the 003/004 sentence).
- **Skeleton footprint over Angular's sizes**: R13's Angular skeletons
  (image 400×400, title 2×20px, subtitle 3×15px) are kept as bar heights,
  but each bar sits in the real line box (title 35.84 → 52px, subtitle
  19.88 → 21px) and the image skeleton takes the real image box (1.62 ratio,
  max 360px → 544px column at 0.712), so nothing shifts at 1440/375. The
  third subtitle line is hidden from 992px (production's subtitle is 3
  lines on mobile, 2 on desktop). The form is drawn field by field (six
  56+22px fields, the 104+22+16px message, the 304×78 reCAPTCHA and the
  45px button, 116px wide from 992px).
- **Shared layout classes**: `components/contact-layout.ts` holds the
  section, content, form, row and actions classes used by `ContactSection`,
  `ContactForm` and `ContactSkeleton`, so the skeleton can't drift.
- **`loading.tsx` includes `BannerCta`**: it is static, so the footer
  doesn't jump when the page arrives. The loader only covers
  `(public)/contacto`; `/contacto/gracias` lives in `(standalone)`.

## Implementation notes (T044–T048, 2026-09-24)

- **Parity (T044)**: production vs the build on 3100 at 1440/1024/768/375
  (initial, focus + floating label, typing, counter, button hover, empty
  submit → errors, select open, option selected, reCAPTCHA box + error,
  `/contacto/gracias`). Rects are relative to the `h1` and text is measured
  glyph to glyph (Angular's templates keep surrounding whitespace). Result:
  **max Δ 1.2px** in every state and width (the floating label sits 1px
  higher); thanks 0px; same fonts, sizes, weights, tracking, colors and
  opacity. `POST /contacts/` was aborted on both sides and never attempted.
  The "Procesando..." layer (local only) was checked on a screenshot and in
  the E2E.
- **Fixes found by the parity** (each with a failing test first):
  - subtitle at **opacity 0.6** (Angular's `.info`), in `ContactSection`;
  - **Material's leading space** before every error: `<mat-error> (*) … </mat-error>`
    keeps its space after Material's inline-block strut, so production's
    text starts 3.3px in. Drawn with a preserved-space `::before`
    (`MATERIAL_LEADING_SPACE` in `outlined-field.tsx`) so the text and the
    accessible name stay the message; the standalone reCAPTCHA/interests
    errors get the same space in a `span` after their strut;
  - **select arrow color**: grey, indigo `rgba(63,81,181,0.87)` with focus or
    open, red `rgba(244,67,54,0.87)` while invalid (Material's
    `mat-select-arrow`), in `OutlinedSelect`;
  - **skeleton lines per width**: the title takes 1 line from 532px to
    991px and the subtitle 2 lines from 462px and 1 from 908px to 991px, so
    the skeleton hides the extra bars there (measured on production's copy;
    other copy may differ by a line). Skeleton vs loaded page: **≤1px** at
    1440, 1024, 992, 991, 920, 768, 600, 500 and 375 (section, image,
    content, fields, reCAPTCHA, button, banner, footer). The page is static
    and prefetched whole, so the check swaps the loaded section for
    `ContactSkeleton`'s server markup.
- **Accepted differences** (no visual effect): Angular's `<form>` also wraps
  the header (ours starts at the fields; the bottom edges match); the
  reCAPTCHA error box keeps the 20px line of the Material strut emulation
  (glyphs at the same place); the select panel's shadow list has Tailwind's
  transparent ring layers before the same elevation-8 shadow; and the
  documented decisions (single `h1`, canonical/OG, 400 message).
- **005 re-check**: the shared field changes also apply to "Quiero vender".
  Its parity against production is ≤1.2px in every state and width except
  `/quiero-vender/gracias/1`, whose title is the natural copy on purpose
  (005 research R10: Angular compares a string to `1`, so production always
  shows the legal copy). Against the pre-refactor measurements the only
  change is the +3.3px leading space of the error messages (toward
  production).
- **E2E (T045)**: `e2e/contacto.spec.ts`, 7 tests. The empty-submit test
  swaps in a reCAPTCHA stub that never solves, so all 8 messages show. An
  `afterEach` fails if the browser requested `api.pasalaposta.com` or
  `/contacts/`. The select helper (here and in `quiero-vender.spec.ts`) now
  waits for the panel to finish closing: the legal 005 test picked options
  from the fading "Tipo de documento" panel about 2 runs out of 3; with
  the wait, 3/3 green.
- **Counts**: 417 tests (84 files), `tsc` and `lint` clean; coverage
  95.87/87.82/97.35/97.45 overall; every `features/contact/**`,
  `shared/**` and `features/want-to-sell/**` file ≥80% on all four metrics
  (lowest: `contact-section.tsx` branches 83.33, `asset-checkbox-list.tsx`
  83.33/85.71). No coverage-only tests were added.
