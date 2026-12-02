# Research: Wizard "Quiero vender"

**Feature**: `005-quiero-vender` | **Fecha**: 2026-09-23

Se reutiliza lo ya decidido en 003/004: fetch de servidor con revalidación,
reintento con `updateTag` + `RetryButton`, `PageContainer`, `BannerCta`, el
limpiador de HTML de `core/` y los breakpoints de Angular (768, 992 y
1200px). Acá va solo lo nuevo.

## R1. Rutas y nombres

- **Decisión**:

  | Ruta | Archivo | Export |
  |---|---|---|
  | `/quiero-vender` | `app/(public)/quiero-vender/page.tsx` | `redirect("/quiero-vender/paso/1")` |
  | `/quiero-vender/paso/[step]` | `.../paso/[step]/page.tsx` | `WantToSellStepPage` |
  | `/quiero-vender/gracias/[type]` | `.../gracias/[type]/page.tsx` | `WantToSellThanksPage` |

  La feature va en `features/want-to-sell/`. En las dos rutas dinámicas,
  `params` es una `Promise` y se espera con `await` (Principio VI).
- **Alternativa**: redirect en `next.config.ts`. Se descarta para no separar
  la lógica del wizard en dos lugares.

## R2. Guard de pasos en `proxy.ts` con una cookie de avance

- **Restricción**: Principios V y VI. El `SellGuard` debe validar contra
  estado verificable en servidor (cookie o proxy por segmento `[step]`),
  nunca contra `localStorage`.
- **Decisión**:
  - **Cookie** `wts_progress`: guarda el último paso completado (`0`, `1` o
    `2`). Es `httpOnly`, `sameSite=lax`, `path=/quiero-vender`, `secure`
    en producción, y dura 30 días.
  - **Quién la escribe**: la Server Action `completeStep(step)`, al pasar
    de paso. `clearProgress()` la borra tras un envío aceptado.
  - **`proxy.ts` en la raíz**: `matcher: ["/quiero-vender/paso/:step*"]`.
    Usa la función pura `resolveStepRedirect(requested, progress)`:
    - paso no numérico o fuera de 1–3 → `/quiero-vender/paso/1`;
    - paso 2 con `progress < 1` → `/paso/1`;
    - paso 3 con `progress < 2` → `/paso/2`;
    - en cualquier otro caso, deja pasar.
- **Rationale**:
  - La redirección ocurre antes de renderizar (FR-008, SC-002), sin el
    parpadeo de un guard en el cliente.
  - La cookie solo guarda *hasta qué paso llegó*, no datos personales.
  - Falsificarla solo permitiría ver un paso vacío; el envío igual valida
    todo en el servidor (R4).
- **Alternativa descartada**: guardar todo el borrador en la cookie. Datos
  personales (correo, documento) viajarían en cada request, y el borrador
  podría acercarse al límite de 4 KB.
- **Cookie de tipo de persona** `wts_person` (`1` | `2`, mismos atributos
  que `wts_progress`): la escribe `completeStep(1, personType)` y se borra
  junto con el avance tras un envío aceptado. Es solo una pista de layout:
  el paso 3 la lee en el servidor para que el placeholder reserve la
  sección de empresa (sin ella, el formulario de persona jurídica crecía
  352–414px al hidratar, CLS). El borrador sigue mandando sobre qué
  formulario se monta; un valor inválido se ignora.

## R3. Dónde vive el borrador

- **Decisión**: store de Zustand `useWantToSellDraft` con `persist` en
  `localStorage`, bajo la clave `wts_draft`. Guarda:
  - `personType`;
  - `assets` (bienes marcados, valor y mensaje);
  - `contact` (datos personales y de empresa).
- **Rationale**:
  - Cumple FR-007 ("volver más tarde"), igual que Angular.
  - El Principio V solo prohíbe `localStorage` para **sesión/auth**; un
    borrador de formulario no es eso.
  - El guard no depende de este store (R2), así que se cumple "nunca
    contra `localStorage`".
- **Desincronización**: si la cookie dice que el paso 1 está completo pero
  el store está vacío (por ejemplo, otro navegador), el paso 2 se abre con
  el formulario vacío y el paso 3 vuelve a pedir el tipo de persona. Al
  montar el paso 3 sin `personType`, se redirige a `/paso/1`.
- **Vencimiento**: el borrador guarda `savedAt` y se descarta a los 30 días,
  lo mismo que dura la cookie. Así no quedan datos personales
  indefinidamente en `localStorage` (por ejemplo, en una computadora
  compartida).
- **Hidratación**: los pasos esperan a que termine `persist` antes de
  cargar valores en RHF (`useWantToSellDraft.persist.hasHydrated`), para
  no pisar lo que hay con valores vacíos.

## R4. Envío con Server Action y backend simulado fuera de producción

- **Decisión**: la Server Action `submitWantToSell(input)` en
  `features/want-to-sell/actions.ts`:
  1. Valida de nuevo `input` con los mismos esquemas Zod del cliente.
  2. Arma el payload con `buildSubmitPayload()`:
     - quita `business_*` si `person_type === "1"`;
     - `interests` = ids marcados;
     - `active_price` pasa a número;
     - agrega `auction_qty: 1`, `terms_conditions: true` y `recaptcha`.
  3. Si `WANT_TO_SELL_SUBMIT_MODE === "live"`, hace el `POST /want_to_sell/`
     real vía `httpClient`. Con cualquier otro valor, o sin valor (el
     default), usa `mockSubmitWantToSell()`.
  4. Devuelve `{ ok: true, personType }`, `{ ok: false, kind: "validation",
     messages: string[] }` o `{ ok: false, kind: "unknown" }`.
  5. Si el envío se aceptó, llama `clearProgress()`.
- **Backend simulado, determinista para los tests**:
  - correo `rechazo@pasalaposta.test` → 400 con un error por campo;
  - correo `error@pasalaposta.test` → 500;
  - cualquier otro → 201.
- **Rationale**:
  - Clarificación Q1: ninguna prueba crea leads reales.
  - La Server Action corre en el servidor, así que no hay CORS (FR-002).
  - Un modo por variable de entorno que por defecto simula es la opción
    más segura: olvidarse de configurarla nunca manda envíos reales.
- **Variable nueva** (se agrega a la tabla de la constitución):
  `WANT_TO_SELL_SUBMIT_MODE`, con `live` en producción y `mock` o vacío en
  el resto.
- **Alternativa**: Route Handler + TanStack Query. Se descarta porque una
  Server Action es más directa para un submit de formulario y no expone un
  endpoint propio.
- **Verificación del reCAPTCHA (pendiente de confirmar)**:
  - Una Server Action es un endpoint POST público. `submitWantToSell` no
    verifica el token: lo pasa al backend en `recaptcha`, igual que Angular.
  - **Hay que confirmar con el equipo de backend** que
    `POST /want_to_sell/` verifica ese token con Google.
  - Si no lo hace, la alternativa es verificarlo en la Server Action contra
    `https://www.google.com/recaptcha/api/siteverify`. Eso requiere la
    **secret key** como variable de servidor (`RECAPTCHA_SECRET_KEY`), que
    hoy no tenemos.
  - No es un riesgo nuevo: Angular tiene el mismo comportamiento.

## R5. Formularios: React Hook Form + Zod (Principio I)

- **Decisión**: agregar `react-hook-form`, `zod` y `@hookform/resolvers`.
  Un esquema por paso en `features/want-to-sell/schemas.ts`:
  - **`personTypeSchema`**: enum `"1"` o `"2"`.
  - **`assetsSchema`**:
    - `interests`: al menos uno marcado;
    - `activePrice`: string numérico con separadores, obligatorio;
    - `description`: 1 a 500 caracteres.
  - **`contactSchema`**:
    - `name`, `lastName`, `documentType`, `documentNumber` (solo dígitos y
      puntos, como el regex de Angular), `email` (regex de Angular),
      `cellPhone` (dígitos) y `recaptcha`;
    - se refina con `personType === "2"`, que exige `businessName`,
      `businessNumber` (dígitos), `businessArea` y `businessAddress`.

> **Changed 2026-11-25** (owner): `documentNumber` no longer uses the generic numeric pattern. It is checked with the shared rules by the selected document type (`shared/lib/document-rules.ts`, also used by `/registrarse`), and `cellPhone` must be exactly 9 digits. `contactSchema(personType, documentTypes)` receives the CMS types; with none, only "required" and a 20-character cap apply.

- **Mensajes de error**: los de Angular:
  - "(*) Campo requerido." (con punto) en la lista de bienes, "Mensaje",
    nombres, apellidos, tipo de documento, teléfono, empresa y reCAPTCHA;
  - "(*) Campo requerido" (sin punto) en valor estimado, correo y número de
    documento, que usan los `AppUtils.getError*` (verificado en producción
    el 2026-09-23);
  - "(*) Solo números";
  - los de correo y documento que arma `AppUtils`, a portar textualmente.
- **Scroll al primer inválido** (FR-013): `shouldFocusError` de RHF, más
  `scrollIntoView({ block: "center" })` en `onInvalid`.

## R6. Máscara de moneda (Principio I: `react-imask`)

- **Decisión (revisada al implementar, leyendo `currency-mask.directive.ts`)**:
  - La máscara de Angular acepta solo dígitos (sin decimales), hasta 10,
    con el prefijo `"USD "` y comas de miles (`USD 1,250`).
  - Con `react-imask`: `mask: "USD num"` y `blocks.num` con
    `mask: Number`, `scale: 0`, `thousandsSeparator: ","` y un máximo de 10
    dígitos.
  - No se replica un bug de Angular, que agrupa mal los números de 7 o más
    dígitos (`1,234,5678`): se usa la agrupación estándar.
- **Envío**: `toNumber()` porta `AppUtils.toNumber` (deja solo los
  dígitos) y se envía `active_price` como **string de dígitos** (`"1250"`),
  igual que Angular, para no cambiar lo que recibe la API real.
- **Errores del backend**: `AppUtils.showErrors` devuelve solo **el primer
  mensaje del primer campo**. El port devuelve un único `message`.

## R7. reCAPTCHA v2 sin dependencias nuevas

- **Decisión**: componente propio `shared/components/recaptcha.tsx`
  (`"use client"`):
  - carga `https://www.google.com/recaptcha/api.js?render=explicit&hl=es`
    con `next/script`;
  - llama `grecaptcha.render(el, { sitekey, callback, "expired-callback" })`;
  - expone `reset()` con `useImperativeHandle`.

  La site key sale de `NEXT_PUBLIC_RECAPTCHA_SITE_KEY`, con la clave de
  producción como default (Clarificación Q2).
- **Rationale**: `react-google-recaptcha` es CommonJS y usa un script
  global; el Principio VI exige auditarlo. Un wrapper de unas 50 líneas con
  el render explícito de Google evita la dependencia.
- **En tests**: se mockea el componente (unitarios). En E2E se intercepta
  `api.js` con un stub que llama al callback con un token fijo; el backend
  simulado no lo verifica.
- **Variable nueva**: `NEXT_PUBLIC_RECAPTCHA_SITE_KEY`.

## R8. Navegación entre pasos

- **Decisión**: "Siguiente" hace lo siguiente:
  1. valida el paso con RHF;
  2. guarda en el store;
  3. `await completeStep(n)` (cookie);
  4. `router.push("/quiero-vender/paso/" + (n + 1))`.

  "Anterior" guarda el borrador parcial (sin validar, igual que Angular) y
  hace `router.push` al paso anterior, sin tocar la cookie.
- **Rationale**: cada paso es una URL real, así que funcionan la recarga y
  el botón atrás del navegador (FR-007/008). Angular usaba
  `location.replaceState` y rompía el historial; esto es una mejora menor
  y visible.

## R9. Contenido del wizard

- **Decisión**: `fetchWantToSellContent()` hace `GET /want-to-sell-page/1/`
  desde el servidor, con `revalidate: 3600` y la tag `want-to-sell-content`.
  Lo usan las páginas de paso y de gracias. Error → `WantToSellError` con
  `RetryButton` y una Server Action `updateTag`, como en 003/004.
- **Mapper**:
  - `interests`, `documentTypes` y `businessAreas` como `{ id, name }[]`
    en el orden del backend;
  - las descripciones de gracias, limpiadas con `sanitizeRichText`.
- **Listas vacías**: una lista obligatoria vacía da estado `error` (spec
  Casos Límite).

## R10. Página de gracias

- **Decisión**: `gracias/[type]`: `"1"` usa `thanks1_*` y cualquier otro
  valor usa `thanks2_*`. Corrige el bug de Angular, que comparaba un string
  con el número 1. Es un Server Component, sin guard.

## R11. Campos de formulario con el estilo de Material "outline"

- **Decisión**: componentes propios en `features/want-to-sell/components/fields/`:
  - `OutlinedField`: label flotante sobre el borde, error y hint; lo usan
    input, textarea y select;
  - `AssetCheckboxList`.

  El select usa el `Select` de shadcn (base-ui), que se agrega con la CLI y
  se reestiliza.
- **Rationale**: producción usa `mat-form-field appearance="outline"`. No
  hay equivalente en shadcn; se replica midiendo producción.
- **Paridad**: las medidas del outline (alto, radio, color del borde y del
  foco, posición del label) se toman en vivo en la tarea de paridad.
- **Alcance**: quedan dentro de la feature y no en `shared/`, porque solo
  hay un consumidor. Se promueven cuando llegue el wizard de registro
  (Principio II, igual que en 004 R3).

## R12. SEO

- **Decisión**:
  - **Paso 1**: título "Quiero vender | Pasa La Posta", la descripción de
    la ruta Angular, canónica `${SITE_URL}/quiero-vender/paso/1` y Open
    Graph; entra en el sitemap.
  - **Pasos 2 y 3 y gracias**: `robots: { index: false, follow: false }`.
  - **Sin JSON-LD**: Angular agrega un `HowTo` ("Cómo vender tu vehículo
    en subasta"), pero el texto no describe el wizard y Google retiró los
    resultados enriquecidos de `HowTo` en 2023. Es el mismo criterio que
    004.

## R13. Loading

- **Decisión**: `paso/[step]/loading.tsx` con esqueletos del stepper, el
  título, 2 líneas y 2 círculos con texto, como en Angular.
