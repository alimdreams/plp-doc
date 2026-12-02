# Contracts: Página "Contacto"

## 1. `GET {API}/contact-page/1/` (contenido)

- **Llamado desde**: el servidor, con `revalidate: 3600` y la tag
  `contact-content`.
- **Producción**: verificado el 2026-09-23 (200; headers `allow: GET`,
  `vary: Origin, Cookie`). `GET {API}/contact-page/` (lista) también
  responde `{ count: 1, results: [...] }`; no se usa.

Respuesta real de producción:

```json
{
  "page_title": "Contacto",
  "title": "¡Contáctanos! Estamos para ayudarte",
  "sub_title": "Si tienes dudas acerca de nuestros procesos de subasta por favor póngase en contacto por este medio para atenderlo a la brevedad.",
  "image": "https://plp-statics.s3.amazonaws.com/page/contact/Imagen-45.jpg",
  "thanks_title": "¡GRACIAS!",
  "thanks_description": "<p>Su mensaje ha sido enviado a nuestro equipo de Pasa La Posta&reg;.</p>",
  "register": {
    "register_title": "Ya tienes la idea, nosotros te ayudamos con el equipo",
    "register_sub_title": "¿Aún no te has registrado?",
    "register_button_text": "¡Regístrate!",
    "register_button_url": "https://www.pasalaposta.com/registrarse"
  }
}
```

```ts
interface RawContactContent {
  page_title?: string | null;         // ignorado
  title?: string | null;              // HTML (innerHTML en Angular)
  sub_title?: string | null;          // HTML
  image?: string | null;              // URL absoluta, host plp-statics.s3.amazonaws.com
  thanks_title?: string | null;
  thanks_description?: string | null; // HTML
  register?: unknown;                 // ignorado
}
```

## 2. `POST {API}/contacts/` (envío; solo con `CONTACT_SUBMIT_MODE=live`)

- **Llamado desde**: la Server Action `submitContact`. Nunca desde el
  navegador. **Nunca se llamó** durante el relevamiento ni la paridad.
- **Metadatos reales** (`OPTIONS {API}/contacts/`, 2026-09-23; `allow: POST,
  OPTIONS`; `GET` → 405 `{"detail":"Método \"GET\" no permitido."}`):

```json
{
  "name": "Contact List",
  "parses": ["application/json", "application/x-www-form-urlencoded", "multipart/form-data"],
  "actions": {
    "POST": {
      "name":            { "type": "string", "required": true, "label": "Nombres", "max_length": 150 },
      "last_name":       { "type": "string", "required": true, "label": "Apellidos", "max_length": 150 },
      "document_type":   { "type": "field",  "required": true, "label": "Tipo de Documento" },
      "document_number": { "type": "string", "required": true, "label": "N° Documento", "max_length": 20 },
      "email":           { "type": "string", "required": true, "label": "Correo electrónico", "max_length": 150 },
      "phone":           { "type": "string", "required": true, "label": "Teléfono", "max_length": 150 },
      "message":         { "type": "string", "required": true, "label": "Mensaje" },
      "recaptcha":       { "type": "string", "required": true, "label": "Recaptcha" }
    }
  }
}
```

(Se omiten `read_only: false` y `renders` por brevedad.)

Payload que arma `buildContactPayload`:

```ts
interface ContactPayload {
  name: string;             // máx 150
  last_name: string;        // máx 150
  document_type: "1" | "3" | "4" | "5"; // string, como el mat-select de Angular
  document_number: string;  // máx 20; /^-?[\d.]+(?:e-?\d+)?$/
  email: string;            // máx 150; en minúsculas (appLowercase)
  phone: string;            // máx 150; solo dígitos (Angular mandaba number)
  message: string;          // máx 500 en el cliente; sin límite en el backend
  recaptcha: string;        // token de reCAPTCHA v2
}
```

Ejemplo:

```json
{
  "name": "Ana",
  "last_name": "Pérez Díaz",
  "document_type": "1",
  "document_number": "45678912",
  "email": "ana@pasalaposta.test",
  "phone": "987654321",
  "message": "Quisiera saber cómo participar en una subasta.",
  "recaptcha": "test-token"
}
```

| Respuesta | `ContactSubmitResult` |
|---|---|
| 2xx | `{ ok: true }` |
| 400 con `{ campo: string[] \| string }` | `{ ok: false, kind: "validation", message }`: primer mensaje del primer campo (`firstErrorMessage`) |
| 401 con `{ message: string }` | `{ ok: false, kind: "unauthorized", message }` |
| 400/401 sin mensaje legible, otro no-2xx, red | `{ ok: false, kind: "unknown" }` → "Error al procesar datos" |

La forma del 400/401 se asume (DRF + `AppUtils.showError`); no se verificó
con un envío real.

### Backend simulado (`CONTACT_SUBMIT_MODE` ≠ `live`)

| `email` | Respuesta simulada |
|---|---|
| `rechazo@pasalaposta.test` | 400 `{ "email": ["Introduzca una dirección de correo electrónico válida."] }` |
| `error@pasalaposta.test` | 500 |
| cualquier otro | 201 `{}` |

El simulado no verifica el token del reCAPTCHA (acepta `test-token`).

## 3. Server Actions (`features/contact/actions.ts`)

| Acción | Entrada | Efecto |
|---|---|---|
| `submitContact(input: ContactSubmitInput)` | valores del formulario + recaptcha | Valida con `contactFormSchema`; si es inválido devuelve `unknown` sin enviar. Envía (live o simulado) y devuelve `ContactSubmitResult` |
| `retryContactContent()` | — | `updateTag("contact-content")` |

## 4. Contrato de UI

| Ruta | Chrome | Metadata |
|---|---|---|
| `/contacto` | header, footer, widget de WhatsApp (`app/(public)/layout.tsx`) | título "Contacto \| Pasa La Posta", descripción, canónica `${SITE_URL}/contacto`, Open Graph propio; en el sitemap |
| `/contacto/gracias` | ninguno (`app/(standalone)`) | título "Contacto \| Pasa La Posta", `robots: noindex, nofollow`; fuera del sitemap |

Textos visibles fijos:

| Elemento | Texto |
|---|---|
| Etiquetas | "Nombres", "Apellidos completos", "Tipo de documento", "Número de documento", "Correo electrónico", "Teléfono", "Mensaje" |
| Opciones | "DNI", "Pasaporte", "Carnet de extranjería", "Otros" |
| Contador | "{n} / 500 caracteres max." |
| Botón | "Enviar datos" |
| Capa de envío | "Procesando..." |
| Error general | "Error al procesar datos" |
| Gracias | "Visítanos", "REGRESAR A INICIO" |

Mensajes de validación tras enviar vacío, en orden del DOM (producción,
`errors-1440.json`):

```json
[
  "(*) Campo requerido.",
  "(*) Campo requerido.",
  "(*) Campo requerido.",
  "(*) Campo requerido",
  "(*) Campo requerido",
  "(*) Campo requerido.",
  "(*) Campo requerido.",
  "(*) Campo requerido."
]
```

(Nombres, Apellidos, Tipo de documento, Número de documento, Correo,
Teléfono, Mensaje y reCAPTCHA.)
