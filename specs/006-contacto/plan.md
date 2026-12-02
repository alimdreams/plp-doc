# Implementation Plan: Página "Contacto"

**Branch**: `006-contacto` | **Date**: 2026-09-23 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/006-contacto/spec.md`

## Summary

Migrar la página pública `/contacto` (formulario de un paso) y su página de
gracias `/contacto/gracias`. Es el segundo formulario con envío del proyecto,
así que primero se promueve a `shared/` lo que `005` dejó dentro de su
feature a la espera de un segundo consumidor.

- **Refactor previo (Foundational)**: `OutlinedField`/`OutlinedSelect`, el
  tipo `Option`, `focusFirstInvalid`, `firstErrorMessage`, los mensajes y
  patrones de Angular y `Thanks` pasan de `features/want-to-sell` a
  `shared/`. "Quiero vender" no cambia de comportamiento ni de aspecto
  (FR-019, SC-007) y se verifica con sus unitarios y su E2E.
- **Contenido**: se obtiene del servidor (`contact-page/1/`), con
  revalidación de 1 h y la tag `contact-content`; error con `RetryButton` +
  `updateTag`, como en 003–005.
- **Formulario**: React Hook Form + Zod, con los campos outline compartidos y
  el reCAPTCHA compartido. Opciones de documento fijas.
- **Envío**: una Server Action valida de nuevo, arma el payload de Angular y
  **solo con `CONTACT_SUBMIT_MODE=live`** llama a `POST /contacts/`; en el
  resto usa un backend simulado determinista (Clarificación 2026-09-23).
- **Errores**: toasts con `sonner` (400 → primer mensaje del backend, 401 →
  `message`, resto → "Error al procesar datos").
- **Gracias**: `app/(standalone)/contacto/gracias`, reutilizando `Thanks`.
- **Paridad**: contra producción a 1440/1024/768/375, sin enviar nunca.

## Technical Context

- **Language/Version**: TypeScript 5 (strict), React 19.2, Next.js 16.3 (App
  Router, Turbopack). Esta versión de Next tiene cambios incompatibles con
  versiones anteriores: antes de escribir código, leer en
  `node_modules/next/dist/docs/01-app/`:
  - `02-guides/forms.md` y `02-guides/server-actions.md` (Server Action del
    envío);
  - `03-api-reference/04-functions/updateTag.md` (reintento);
  - `03-api-reference/02-components/image.md` (`priority` está deprecado:
    usar `loading="eager"`/`fetchPriority="high"`);
  - `03-api-reference/04-functions/generate-metadata.md`,
    `03-file-conventions/01-metadata/sitemap.md`,
    `03-file-conventions/route-groups.md` y
    `03-file-conventions/loading.md`.
- **Primary Dependencies**: ninguna nueva. Ya instaladas por `005`:
  `react-hook-form`, `zod`, `@hookform/resolvers`, `sonner`,
  `components/ui/select` (shadcn/base-ui) y Tailwind 4.
- **Storage**: ninguno propio. Data Cache de Next para el contenido (tag
  `contact-content`). Sin cookies, sin `localStorage` (formulario de un
  paso, sin borrador ni guard).
- **Testing**: Vitest + RTL (esquema, mapper, payload, simulado/live,
  acción, formulario, sección, metadata, sitemap y los módulos movidos a
  `shared/`) y Playwright E2E `e2e/contacto.spec.ts` con el backend simulado
  y el stub de reCAPTCHA; regresión con `e2e/quiero-vender.spec.ts`.
- **Target Platform**: navegadores modernos, 375 a 1440px o más.
- **Project Type**: web app (Next.js, un solo proyecto).
- **Performance Goals**: `/contacto` servida desde caché (ISR de 1 h). La
  imagen, que en móvil está arriba del pliegue, se carga con prioridad.
- **Constraints**:
  - nunca un envío real fuera de producción, y nunca durante la paridad;
  - el navegador nunca llama a `api.pasalaposta.com`;
  - "Quiero vender" sin regresiones tras el refactor;
  - paridad de 4px o menos; variantes arbitrarias `min-[768|992|1200px]:`.
- **Scale/Scope**: 2 rutas, 2 endpoints, 1 Server Action de envío + 1 de
  reintento, unos 5 componentes nuevos y 7 módulos movidos a `shared/`.

## Constitution Check

*GATE: se evalúa antes de Phase 0 y de nuevo después de Phase 1.*

| Principio | Cumplimiento | Estado |
|---|---|---|
| I. Stack fijo | RHF + Zod, `sonner` para las alertas, shadcn/base-ui para el select, reCAPTCHA con el wrapper ya auditado en `005` (R7 de `005`). Sin dependencias nuevas. | ✅ |
| II. Features | `features/contact/` con `index.ts`. Lo que ahora usan dos features pasa a `shared/` (R2); `shared/` no importa de `features/` (`Thanks` recibe las redes como slot). | ✅ |
| III. Server por defecto | Página, sección, contenido, esqueleto, error y gracias son Server Components. Client: solo `ContactForm` (RHF, reCAPTCHA, toasts). | ✅ |
| IV. Estados explícitos | `SectionState<ContactContent>`; `ContactSubmitResult` tipado; `httpClient` nunca lanza. | ✅ |
| V. Auth | Sin sesión ni guards: la página y la de gracias son públicas y sin guard en Angular (R9). Nada en `localStorage`. | ✅ |
| VI. Mecánicas Next 16 | Sin `params` dinámicos. `proxy.ts` no cambia (no hay guard). Docs de Next 16 citadas en Technical Context. | ✅ |
| VII. TDD ≥80% | Tests primero para cada módulo nuevo y movido; ≥80% en `features/contact/**`; E2E obligatorio (flujo completo de envío). | ✅ |
| VIII. Alias y lint | `@core`, `@shared`, `@features`; cero warnings. | ✅ |
| IX. SEO | `/contacto` con título, descripción, canónica y Open Graph propios y en el sitemap; `/contacto/gracias` `noindex`. | ✅ |
| Variables de entorno | Se agrega `CONTACT_SUBMIT_MODE` a la tabla de la constitución y a `.env.local` (vacía). | ✅ |

**Re-check post-diseño**: sin violaciones de principios. Un desvío de la Bitácora (#7, reCAPTCHA) queda justificado en Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/006-contacto/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/contact-api.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
app/(public)/contacto/
├── page.tsx                               # ContactPage (metadata estática)
├── loading.tsx                            # ContactLoading
└── __tests__/metadata.test.ts

app/(standalone)/contacto/
└── gracias/
    ├── page.tsx                           # ContactThanksPage (sin header/footer/WhatsApp, noindex)
    └── __tests__/{metadata,page}.test.ts(x)

app/(standalone)/quiero-vender/gracias/[type]/page.tsx   # MODIFICADO: Thanks desde @shared
app/sitemap.ts                             # + /contacto
app/__tests__/sitemap.test.ts              # + /contacto

features/contact/
├── index.ts
├── types.ts                               # ContactContent, ContactSubmitInput, ContactSubmitResult
├── constants.ts                           # tag, revalidate, rutas, DOCUMENT_TYPE_OPTIONS, límites, correos simulados
├── client.ts                              # fetchContactContent + mapper
├── schemas.ts                             # contactFormSchema (Zod)
├── actions.ts                             # "use server": submitContact, retryContactContent
├── lib/
│   ├── submit-payload.ts                  # buildContactPayload
│   └── mock-backend.ts                    # mockSubmitContact (determinista)
├── components/
│   ├── contact-section.tsx                # section-contact: imagen + cabecera + formulario
│   ├── contact-form.tsx                   # "use client": campos, reCAPTCHA, envío, capa "Procesando..."
│   ├── contact-skeleton.tsx
│   └── contact-error.tsx                  # RetryButton + retryContactContent
└── __tests__/…

shared/                                    # MOVIDOS desde features/want-to-sell (R2)
├── components/fields/outlined-field.tsx
├── components/fields/outlined-select.tsx
├── components/thanks.tsx                  # + slot `socials`
├── components/__tests__/{outlined-field,outlined-select,thanks}.test.tsx
├── lib/focus-first-invalid.ts
├── lib/submit-errors.ts
├── lib/form-rules.ts                      # mensajes y patrones de Angular (AppUtils)
├── lib/__tests__/{focus-first-invalid,submit-errors,form-rules}.test.ts
└── types/option.ts                        # Option

features/want-to-sell/                     # MODIFICADO: imports a @shared, sin cambios de comportamiento
.specify/memory/constitution.md            # + CONTACT_SUBMIT_MODE
.env.local                                 # + CONTACT_SUBMIT_MODE= (vacía)
vitest.config.ts                           # coverage += features/contact/**
e2e/contacto.spec.ts
```

**Structure Decision**: se sigue el patrón de 003–005 (`app/` solo rutas,
`features/contact` con un único punto de entrada). Lo nuevo es la primera
promoción de piezas de una feature a `shared/`, que se hace como fase
Foundational, con "Quiero vender" verde antes de empezar la página nueva.

`shared/` hoy solo tiene `components/`; se agregan `shared/lib/` (utilidades
puras sin dominio) y `shared/types/` (tipos compartidos), y los campos van en
`shared/components/fields/`. `AssetCheckboxList` y todo lo propio del wizard
se quedan en `features/want-to-sell`.

`/contacto/gracias` es independiente en producción (sin header, footer ni
widget), así que va en el grupo `app/(standalone)/`, igual que la de "Quiero
vender"; la URL no cambia.

No hay script de actualización de contexto de agente en
`.specify/scripts/bash/` (spec-kit 1.0.6 de este repo); no se toca ningún
archivo de agente.

## Complexity Tracking

| Desvío | Por qué | Alternativa descartada |
|---|---|---|
| Bitácora de Decisiones #7 de la constitución dice "reCAPTCHA v2 vía `react-google-recaptcha`", pero se reutiliza `shared/components/recaptcha.tsx` (wrapper propio de `005`, R7 de `005`) | Ya está en producción de código, testeado y auditado para Turbopack (Principio VI); `react-google-recaptcha` es CommonJS con script global. Esta feature no agrega ninguna dependencia ni cambia la decisión, solo la reutiliza | Agregar `react-google-recaptcha` solo para contacto: dos implementaciones de reCAPTCHA en el mismo sitio |

**Follow-up (fuera de esta feature)**: proponer una enmienda PATCH de la
Bitácora #7 para reflejar el wrapper propio, con el procedimiento de
enmienda de la constitución.

## Riesgos y seguimiento

- **Refactor de `005`**: mover módulos puede romper imports o el aspecto de
  "Quiero vender". Mitigación: se mueve sin cambiar el código (salvo imports
  y el slot de `Thanks`), se mueven sus tests con ellos y se corre la
  regresión completa (unitarios + `e2e/quiero-vender.spec.ts`) antes de
  empezar `/contacto` y de nuevo al final.
- **Envío real**: el default del modo es simulado, así que un deploy sin la
  variable **no** envía. Debe quedar en el checklist de deploy de producción
  (`CONTACT_SUBMIT_MODE=live`) y en la nota del PR.
- **Paridad sin enviar**: la medición en producción aborta cualquier
  `POST /contacts/` con `page.route` antes de tocar el botón.
- **Respuestas de error del backend no verificadas**: la forma del 400/401
  de `POST /contacts/` se asume (DRF); si difiere, se cae al mensaje genérico,
  que es lo que Angular muestra hoy.
- **reCAPTCHA en local** y **verificación del token en backend**: mismas
  notas que `005` (R4/R7 de `005`).
