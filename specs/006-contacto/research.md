# Research: Página "Contacto"

**Feature**: `006-contacto` | **Fecha**: 2026-09-23

Se reutiliza lo ya decidido en 003–005: fetch de servidor con revalidación,
reintento con `updateTag` + `RetryButton`, `PageContainer`, `BannerCta`,
`sanitizeRichText`/`RichText`, los breakpoints de Angular (768, 992 y
1200px), el wrapper de reCAPTCHA (R7 de `005`), el backend simulado por
variable de entorno (R4 de `005`) y el `mat-form-field outline` replicado
(R11 de `005`). Acá va solo lo nuevo o lo que cambia. Fuente de los hechos:
el relevamiento de Angular y producción del 2026-09-23 (payloads en
`contracts/contact-api.md`).

## R1. Rutas y nombres

- **Decisión**:

  | Ruta | Archivo | Export |
  |---|---|---|
  | `/contacto` | `app/(public)/contacto/page.tsx` | `ContactPage` |
  | `/contacto` (carga) | `app/(public)/contacto/loading.tsx` | `ContactLoading` |
  | `/contacto/gracias` | `app/(standalone)/contacto/gracias/page.tsx` | `ContactThanksPage` |

  La feature va en `features/contact/` (el módulo Angular es `contact`).
  Ninguna ruta tiene segmentos dinámicos.
- **Alternativa**: `/contacto/gracias` dentro de `(public)` ocultando el
  chrome con CSS. Se descarta: en producción es una página independiente y
  `005` ya estableció el grupo `(standalone)` para eso.

## R2. Promoción a `shared/` (Foundational)

- **Restricción**: Principio II (`shared/` = UI reutilizable sin dominio).
  `005` R11 dejó los campos en su feature "hasta que haya un segundo
  consumidor"; `/contacto` lo es.
- **Decisión**: mover sin cambiar comportamiento ni estilos:

  | Desde `features/want-to-sell/` | Hacia | Nota |
  |---|---|---|
  | `components/fields/outlined-field.tsx` | `shared/components/fields/outlined-field.tsx` | `OutlinedField`, `OutlinedInput`, `OutlinedTextarea`, `outlinedControlClassName`, `outlinedInputClassName` |
  | `components/fields/outlined-select.tsx` | `shared/components/fields/outlined-select.tsx` | usa `@/components/ui/select` |
  | `Option` de `types.ts` | `shared/types/option.ts` | `features/want-to-sell/types.ts` lo re-exporta (`export type { Option } from "@shared/types/option"`) para no tocar sus consumidores internos |
  | `lib/focus-first-invalid.ts` | `shared/lib/focus-first-invalid.ts` | sin cambios |
  | `lib/submit-errors.ts` | `shared/lib/submit-errors.ts` | es genérico (`{campo: [msg]}` de DRF) |
  | `ERROR_*` de `constants.ts` + `EMAIL_PATTERN`, `DOCUMENT_NUMBER_PATTERN`, `DIGITS_ONLY` de `schemas.ts` | `shared/lib/form-rules.ts` | los textos y regex de `AppUtils` son iguales en los dos formularios |
  | `components/thanks.tsx` | `shared/components/thanks.tsx` | + prop `socials: ReactNode` (ver abajo) |

  - **Se queda en la feature**: `asset-checkbox-list.tsx`, el esqueleto, el
    error, `DESCRIPTION_MAX_LENGTH`, los correos simulados y todo lo del
    wizard.
  - **`Thanks` y las redes**: hoy importa `SocialNetworks` de
    `@features/layout`. Un módulo de `shared/` no puede depender de una
    feature, así que `Thanks` recibe `socials?: ReactNode` y lo pinta dentro
    del contenedor que ya lo oculta bajo 992px (`hidden min-[992px]:flex`).
    Las dos páginas de gracias (`app/`) le pasan `<SocialNetworks />`.
  - **Tests**: se mueven con su módulo (`fields.test.tsx` se divide: el
    bloque `OutlinedSelect` pasa a
    `shared/components/__tests__/outlined-select.test.tsx`; el de
    `WantToSellSkeleton` se queda). Se agregan tests propios para
    `outlined-field`, `focus-first-invalid` y `form-rules`, que hoy solo se
    cubren de forma indirecta (`shared/**` está en `coverage.include`).
  - **Regresión**: `npx vitest run features/want-to-sell shared` y
    `e2e/quiero-vender.spec.ts` en verde, antes y después (SC-007).
- **Alternativa descartada**: copiar los campos en `features/contact`.
  Duplicaría ~200 líneas de estilos de paridad que tienen que evolucionar
  juntos.
- **Alternativa descartada**: mover `SocialNetworks` a `shared/`. Arrastra
  las constantes de redes del layout; el slot es más chico y reversible.

## R3. Contenido de la página

- **Decisión**: `fetchContactContent()` hace `GET /contact-page/1/` desde el
  servidor con `next: { revalidate: 3600, tags: ["contact-content"] }` y
  devuelve `SectionState<ContactContent>`; nunca lanza.
- **Mapper**:
  - `titleHtml` (de `title`) y `subtitleHtml` (de `sub_title`) como HTML
    limpio con `sanitizeRichText`; `""` → `null`.
  - `image`: URL o `null` (host `plp-statics.s3.amazonaws.com`, ya en
    `images.remotePatterns`).
  - `thanks.title` y `thanks.descriptionHtml` (limpio).
  - Se ignoran `page_title` y `register`.
- **Estado**: `error` si falla el HTTP o el cuerpo no es un objeto. No hay
  `empty`: sin título, subtítulo o imagen solo se omite ese bloque (spec
  Casos Límite).
- **Reintento**: `retryContactContent()` (`"use server"`) llama
  `updateTag("contact-content")`; `ContactError` usa `RetryButton`.
- **Sin `delay(500)`**: el retraso artificial del servicio Angular no se
  porta.

## R4. Estado de error sin bloquear el formulario

- **Decisión**: si el contenido falla, `ContactSection` muestra
  `ContactError` (mensaje + reintentar) en el lugar de la cabecera, no
  muestra la imagen, y **sigue** mostrando `ContactForm`.
- **Rationale**: a diferencia de `005` (el wizard necesita las listas del
  backend), el formulario de contacto es fijo; bloquearlo por un fallo del
  CMS le quitaría al visitante justamente la vía para avisar del problema.
  Angular deja un esqueleto infinito, así que no hay paridad que preservar.
- **Gracias**: si el contenido falla, `ContactThanksPage` muestra
  `ContactError` (no hay nada más que mostrar), igual que `005`.

## R5. Formulario: React Hook Form + Zod

- **Decisión**: `contactFormSchema` en `features/contact/schemas.ts`, con los
  mensajes y patrones de `@shared/lib/form-rules` (R2):

  | Campo | Regla | Mensajes |
  |---|---|---|
  | `name` | obligatorio (trim), máx 150 | `(*) Campo requerido.` |
  | `lastName` | obligatorio (trim), máx 150 | `(*) Campo requerido.` |
  | `documentType` | `1 \| 3 \| 4 \| 5` (número), no `null` | `(*) Campo requerido.` |
  | `documentNumber` | obligatorio (trim), `/^-?[\d.]+(?:e-?\d+)?$/`, máx 20 | `(*) Campo requerido` / `(*) Solo números` |
  | `email` | obligatorio (trim), `EMAIL_PATTERN` de Angular, máx 150 | `(*) Campo requerido` / `(*) No es un correo válido` |
  | `phone` | obligatorio (trim), `/^\d+$/`, máx 150 | `(*) Campo requerido.` / `(*) Solo números` |
  | `message` | obligatorio (trim), máx 500 | `(*) Campo requerido.` |
  | `recaptcha` | string no vacío | `(*) Campo requerido.` |

  Los máximos también van como `maxLength` en los inputs (así nunca se ve un
  error de longitud; Zod es la barrera del servidor).
- **Errores visibles**: `mode: "onTouched"` + `reValidateMode: "onChange"`,
  que equivale al `ErrorStateMatcher` de Material (se ven tras tocar el
  campo o tras intentar enviar).
- **Correo en minúsculas**: `onChange` reemplaza el valor por
  `value.toLowerCase()` (directiva `appLowercase`).
- **Teléfono**: `type="tel"` + `inputMode="numeric"` (como `cellPhone` de
  `005`), no `type="number"` como Angular (R11).
- **Autocompletado**: `autoComplete` `given-name`, `family-name`, `email` y
  `tel` en lugar del `autocomplete="off"` de Angular (mejora invisible).
- **Scroll al primer inválido** (FR-009): `focusFirstInvalid(formRef)` de
  `shared/lib`, que respeta el orden del DOM (el select es un `Controller`).
- **Encabezado**: el título se renderiza como `h1` (Angular usa `h2`, pero es
  el único encabezado de la página; mismo estilo), con el HTML limpio vía
  `dangerouslySetInnerHTML`. El subtítulo usa `RichText`.

## R6. Tipo de documento fijo

- **Decisión**: `DOCUMENT_TYPE_OPTIONS: Option[]` en
  `features/contact/constants.ts`:
  `[{ id: 1, name: "DNI" }, { id: 3, name: "Pasaporte" }, { id: 4, name: "Carnet de extranjería" }, { id: 5, name: "Otros" }]`.
- **Rationale**: paridad con el template de Angular (hardcodeado). Los ids
  coinciden con los `document_types` del backend de "Quiero vender"; solo
  cambia "Otros" (acá) vs "Otro" (allá). No se lee del backend.

## R7. Envío con Server Action y backend simulado fuera de producción

- **Decisión**: `submitContact(input)` en `features/contact/actions.ts`:
  1. Valida `input` con `contactFormSchema`; si falla →
     `{ ok: false, kind: "unknown" }` sin enviar.
  2. Arma el payload con `buildContactPayload(values)` (contracts §2):
     `document_type` como string, `email` en minúsculas y `phone` como string.
  3. Si `process.env.CONTACT_SUBMIT_MODE === "live"`, hace
     `httpClient.post("/contacts/", payload, { cache: "no-store" })`. Con
     cualquier otro valor, o sin valor, usa `mockSubmitContact(payload)`.
  4. Mapea la respuesta (R8) a `ContactSubmitResult`.
- **Backend simulado** (`features/contact/lib/mock-backend.ts`), determinista:
  - `rechazo@pasalaposta.test` → 400
    `{ "email": ["Introduzca una dirección de correo electrónico válida."] }`;
  - `error@pasalaposta.test` → 500;
  - cualquier otro → 201.
  Los correos son los mismos que `005` (constantes propias de la feature,
  para no acoplar las dos features por datos de prueba).
- **Variable propia** `CONTACT_SUBMIT_MODE` (y no una genérica): permite
  habilitar un formulario en producción sin el otro; se agrega a la tabla de
  la constitución y a `.env.local` vacía.
- **Sin sesión**: el envío no agrega `Authorization`. Angular lo agrega solo
  si hay sesión y el backend no lo exige; la sesión todavía no existe en
  Next (llega con `core/auth`).
- **reCAPTCHA en el backend**: igual que `005` R4, el token se pasa en
  `recaptcha` y se asume que `POST /contacts/` lo verifica (el serializer lo
  exige). Queda en la misma consulta pendiente con backend.
- **Alternativa**: Route Handler + TanStack Query. Se descarta por lo mismo
  que en `005`: una Server Action es más directa y no expone un endpoint.

## R8. Mensajes de error del envío

- **Decisión** (Clarificación 2026-09-23, mejora sobre Angular):

  | Respuesta | `ContactSubmitResult` | Toast |
  |---|---|---|
  | 2xx | `{ ok: true }` | — (navega) |
  | 400 con `{ campo: [msg] \| msg }` | `{ ok: false, kind: "validation", message }` (primer mensaje, `firstErrorMessage`) | `message` |
  | 401 con `{ message }` | `{ ok: false, kind: "unauthorized", message }` | `message` |
  | 400/401 sin mensaje legible, 403, otro status, red | `{ ok: false, kind: "unknown" }` | "Error al procesar datos" |

- **En el cliente**: `toast.error(...)`, `recaptchaRef.current?.reset()`,
  `setValue("recaptcha", "")` y los demás datos intactos.
- **Rationale**: Angular muestra "Error al procesar datos" ante un 400, lo
  que no le dice al visitante qué corregir. Reusar `firstErrorMessage` da el
  mismo criterio que "Quiero vender".
- **403 (Principio IV)**: el envío es anónimo y todavía no existe sesión en
  Next (`core/auth` llega con su módulo), así que no hay sesión que
  invalidar; un 403 cae en `unknown`. Cuando exista `core/auth`, la
  invalidación centralizada vivirá en el cliente HTTP, no en esta feature.

## R9. Página de gracias

- **Decisión**: `ContactThanksPage` (Server Component) llama
  `fetchContactContent()` y pinta
  `<Thanks title={thanks.title} descriptionHtml={thanks.descriptionHtml} socials={<SocialNetworks />} />`.
  Sin guard (paridad, FR-014): se puede abrir directo.
- **Navegación**: `ContactForm` hace `router.push("/contacto/gracias")` tras
  `{ ok: true }` (constante `CONTACT_THANKS_PATH`). No se resetea el
  formulario (se abandona la página), igual que Angular.

## R10. Doble envío y capa "Procesando..."

- **Decisión**: `useTransition` + un `ref` de envío en curso, como
  `contact-step.tsx` de `005`. Mientras `isPending`:
  - capa `absolute inset-0` blanca al 80% (`rgba(255,255,255,.8)`), radio
    5px, `z-[201]`, con spinner y "Procesando..." (`aria-live="polite"`);
  - el formulario lleva `aria-busy="true"` y el botón `disabled`.
- **Texto del botón**: siempre "Enviar datos" (Clarificación): no se
  replica el cambio a "Procesando..." ni el "ENVIAR DATOS" de Angular.

## R11. Diferencias deliberadas con Angular

| Angular | Next | Motivo |
|---|---|---|
| Canónica a la home, OG global | Canónica y OG propios | bug de producción (R12) |
| 400 → "Error al procesar datos" | primer mensaje del backend | R8 |
| Botón "ENVIAR DATOS" tras un error | siempre "Enviar datos" | inconsistencia |
| Teléfono `type=number` (acepta `e`, `.`, `-`; envía número) | solo dígitos, envía string | el backend declara string |
| Esqueleto infinito si falla el CMS; `delay(500)` | error + reintento; sin demora | Principio IV |
| Snackbar arriba, 100 s, acción "Error" | toast de `sonner` del sitio | Principio I |
| `autocomplete="off"` | `autoComplete` por campo | accesibilidad, sin cambio visual |
| Título `h2` | `h1` con el mismo estilo | único encabezado de la página |
| Campos solo con espacios son válidos | cuentan como vacíos | igual que `005` |

Se mantienen a propósito: el patrón laxo de número de documento, los
textos de error con y sin punto, "Otros", y la página de gracias sin guard.

## R12. SEO

- **Decisión**:
  - **`/contacto`**: `export const metadata` con título "Contacto | Pasa La
    Posta", descripción "Subasta online en Perú de carros, camiones,
    chatarra, maquinaria pesada, etc.", `alternates.canonical`
    `${SITE_URL}/contacto` y `openGraph` { title, description, url
    `${SITE_URL}/contacto`, `locale: "es_ES"`, `type: "website"` }. Entra en
    `app/sitemap.ts` (`changeFrequency: "monthly"`, `priority: 0.5`).
  - **`/contacto/gracias`**: título "Contacto | Pasa La Posta" y
    `robots: { index: false, follow: false }`; no va en el sitemap.
  - **Sin JSON-LD**: Angular no lo tiene en esta página y `ContactPage` no
    da resultados enriquecidos.

## R13. Layout y estilos (medidos en producción)

- **Sección** (`.section-contact`, dentro de `PageContainer`):
  - móvil: `px-4 py-8`, imagen primero y contenido con `mt-6`;
  - `min-[992px]:`: `flex flex-row-reverse items-center justify-center
    gap-10 py-20 px-0`, contenido `max-w-[600px] mt-0`;
  - `min-[1200px]:gap-20`.
- **Imagen** (`next/image`, `alt=""`, decorativa): `w-full object-cover
  aspect-[1.62] rounded-2xl max-h-[360px]`; `min-[992px]:aspect-[0.712]
  min-[992px]:rounded-3xl min-[992px]:max-h-none`. Medida a 1440: 544×764.
  `loading="eager"` + `fetchPriority="high"` (en móvil está arriba del
  pliegue; `priority` está deprecado en Next 16).
- **Título**: 28px/35.84px, peso 500, `tracking-[-0.25px]`, color
  `rgb(35,37,46)`; `min-[992px]:` 45px/52px.
- **Subtítulo**: 14px/19.88px (`min-[992px]:` 14px/21px), `pt-2`, color
  `rgb(84,92,117)`, `text-justify`.
- **Contenido del formulario**: `pt-8` (`min-[992px]:pt-10`).
- **Filas**: apiladas en móvil; `min-[768px]:flex gap-4`;
  `min-[1200px]:gap-6`. Mensaje a ancho completo con `pb-4`.
- **Campos**: los outline compartidos (fila de 78px: 56 + 22 de subscript;
  textarea de 3 filas, 72px), idénticos a `005`.
- **Acciones**: `pt-4`, `min-[992px]:text-end`; botón `w-full
  min-[992px]:w-auto`, fondo `rgb(37,86,240)`, blanco, 14px/21px peso 500,
  `px-[15px] py-[11px]`, `rounded-full` (116×45 a 1440; 343×45 a 375).
- **Esqueletos** (`ContactSkeleton`): imagen 400×400 en escritorio y
  100%×200 en móvil (radio 16), título 2×20px y subtítulo 3×15px.
- **Banner**: `BannerCta variant="community"` después de la sección.
- La tarea de paridad mide 1440, 1024, 768 y 375 y ajusta hasta 4px.
