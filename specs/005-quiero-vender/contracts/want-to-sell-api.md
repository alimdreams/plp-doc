# Contracts: Wizard "Quiero vender"

## 1. `GET {API}/want-to-sell-page/1/` (contenido)

- **Llamado desde**: el servidor, con `revalidate: 3600` y la tag
  `want-to-sell-content`.
- **Producción**: verificado el 2026-09-23. Ojo: `/want-to-sell/1/` da 404.

```ts
interface RawWantToSellContent {
  page_title?: string | null;                 // ignorado
  want_to_sell_title?: string | null;         // "Quiero vender"
  want_to_sell_sub_title?: string | null;     // "¡Es hora de recuperar tu capital de trabajo!..."
  step1_title?: string | null;                // "Tipo de persona"
  step1_sub_title?: string | null;
  step2_title?: string | null;                // "¿Qué bienes puedo vender?"
  step2_sub_title?: string | null;
  step3_title?: string | null;                // "¿Como puedo contactarme?"
  step3_sub_title?: string | null;
  step3_business_title?: string | null;       // "Información de la empresa"
  step3_business_sub_title?: string | null;
  thanks1_title?: string | null;              // "¡Gracias!"
  thanks1_description?: string | null;        // HTML
  thanks2_title?: string | null;              // "¡GRACIAS!"
  thanks2_description?: string | null;        // HTML
  interests?: { id: number; name: string }[];       // 6+ ítems
  document_types?: { id: number; name: string }[];  // DNI, Pasaporte, Carnet de extranjería, Otro
  business_areas?: { id: number; name: string }[];
  register?: unknown;                         // ignorado
}
```

## 2. `POST {API}/want_to_sell/` (envío; solo con `WANT_TO_SELL_SUBMIT_MODE=live`)

- **Llamado desde**: la Server Action `submitWantToSell`. Nunca desde el
  navegador.

```ts
interface SubmitPayload {
  person_type: "1" | "2";
  interests: number[];          // ids marcados
  active_price: string;         // solo dígitos, como Angular ("USD 1,250" → "1250")
  description: string;
  name: string;
  last_name: string;
  document_type: number;
  document_number: string;
  email: string;                // en minúsculas (appLowercase)
  cell_phone: string;
  business_name?: string;       // solo si person_type === "2"
  business_number?: string;     // idem
  business_address?: string;    // idem
  business_area?: number;       // idem
  recaptcha: string;            // token de reCAPTCHA v2
  auction_qty: 1;
  terms_conditions: true;
}
```

| Respuesta | `SubmitResult` |
|---|---|
| 2xx | `{ ok: true, personType }` |
| 400 con `{ campo: string[] \| string }` | `{ ok: false, kind: "validation", message }`: el primer mensaje del primer campo, como `AppUtils.showErrors` |
| cualquier otro error, de red o no-2xx | `{ ok: false, kind: "unknown" }` → "Error al procesar datos" |

### Backend simulado (`WANT_TO_SELL_SUBMIT_MODE` ≠ `live`)

| `email` | Respuesta simulada |
|---|---|
| `rechazo@pasalaposta.test` | 400 `{ "email": ["Este correo ya tiene una solicitud registrada."] }` |
| `error@pasalaposta.test` | 500 |
| cualquier otro | 201 |

## 3. Server Actions (`features/want-to-sell/actions.ts`)

| Acción | Entrada | Efecto |
|---|---|---|
| `completeStep(step: 1 \| 2, personType?)` | paso completado (y tipo de persona en el paso 1) | Guarda `wts_progress = max(actual, step)`; en el paso 1 también `wts_person = personType` (`1` \| `2`, mismos atributos) |
| `submitWantToSell(input)` | borrador + recaptcha | Valida con Zod, envía (live o simulado), borra `wts_progress` y `wts_person` si se acepta y devuelve `SubmitResult` |
| `retryWantToSellContent()` | — | `updateTag("want-to-sell-content")` |

## 4. `proxy.ts`

- `matcher: ["/quiero-vender/paso/:step*"]`.
- Usa `resolveStepRedirect(requestedStep, progressCookie)`:

| Pedido | Progreso | Resultado |
|---|---|---|
| `abc`, `0`, `4`, `9` | cualquiera | redirect `/quiero-vender/paso/1` |
| `1` | cualquiera | pasa |
| `2` | `< 1` | redirect `/quiero-vender/paso/1` |
| `2` | `≥ 1` | pasa |
| `3` | `< 1` | redirect `/quiero-vender/paso/1` |
| `3` | `1` | redirect `/quiero-vender/paso/2` |
| `3` | `2` | pasa |

## 5. Contrato de UI

| Ruta | Metadata |
|---|---|
| `/quiero-vender` | redirect a `/quiero-vender/paso/1` |
| `/quiero-vender/paso/1` | título "Quiero vender \| Pasa La Posta", descripción, canónica, Open Graph; en el sitemap |
| `/quiero-vender/paso/2`, `/paso/3` | `robots: noindex, nofollow` |
| `/quiero-vender/gracias/[type]` | `robots: noindex, nofollow` |
