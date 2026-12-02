---
id: seguridad
title: Seguridad
sidebar_position: 13
description: Capas de seguridad del front end, cookies httpOnly, las guardas de proxy.ts, la protección CSRF de las Server Actions, la sanitización del contenido enriquecido, reCAPTCHA, las variables de entorno sensibles y las cabeceras HTTP.
---

# Seguridad

El front end protege tres cosas: el **token de la API**, que nunca debe llegar al navegador; los **datos personales** que los formularios envían; y el **contenido** que el sitio muestra, que procede de un CMS. La protección se reparte en varias capas que se respaldan entre sí. El proxy filtra antes de renderizar, la página vuelve a comprobar la sesión, la Server Action vuelve a validar y la API hace la comprobación definitiva.

## En este artículo

- Conceptos
- Cómo está implementado
- Hazlo / Evítalo
- Errores comunes
- Pasos siguientes

## Conceptos

| Amenaza | Capa que la mitiga | Dónde está |
|---|---|---|
| Robo del token desde JavaScript | Cookie `httpOnly`; el cliente solo recibe una vista sin token | `core/auth/session-cookie.ts`, `app/api/auth/session/route.ts` |
| Acceso a áreas privadas sin sesión | Guarda optimista en `proxy.ts`; comprobación en la página | `proxy.ts`, `app/(admin)/admin/perfil/page.tsx` |
| Peticiones forjadas desde otro sitio | Origen de las Server Actions y `SameSite=lax` | Next.js, ver la sección CSRF de esta página |
| Entradas inválidas en mutaciones | Validación Zod en la acción y en el formulario | `features/*/schemas.ts` |
| Script inyectado por contenido del CMS | Lista blanca de etiquetas con `sanitize-html` | `core/sanitize-rich-text.ts` |
| Redirección abierta tras el login | Solo rutas del mismo origen | `core/auth/return-url.ts` |
| Robo de secretos por el bundle | Módulos `server-only` y variables sin prefijo `NEXT_PUBLIC_` | Ver la sección Secretos y variables de esta página |
| Bots en formularios | reCAPTCHA en login, registro y contacto | `shared/components/recaptcha.tsx` |

## Cómo está implementado

### Cookies de sesión

La sesión vive en dos cookies. La primera, `plp_session`, contiene el token y el usuario, y es `httpOnly`. La segunda, `plp_signed_in`, solo indica que hay sesión, para pintar la cabecera antes de que cargue el JavaScript; no contiene datos.

```ts title="core/auth/session-cookie.ts" {2}
export function sessionCookieOptions(maxAge: number, production: boolean): CookieOptions {
  return { httpOnly: true, secure: production, sameSite: "lax", path: "/", maxAge };
}
```

`secure` solo se activa en producción, porque `next dev` sirve HTTP plano y Safari descarta esas cookies. La duración sigue la expiración del token, si es un JWT, y si no usa un valor por defecto.

```ts title="core/auth/session.ts" {5}
export async function saveSession(session: StoredSession): Promise<void> {
  const store = await cookies();
  const maxAge = tokenMaxAge(session.token, Math.floor(Date.now() / 1000));
  const production = process.env.NODE_ENV === "production";
  store.set(SESSION_COOKIE, encodeSession(session), sessionCookieOptions(maxAge, production));
  store.set(SIGNED_IN_COOKIE, SIGNED_IN_VALUE, hintCookieOptions(maxAge, production));
}
```

El cliente no lee `plp_session`. Pide la vista de sesión a `GET /api/auth/session`, que responde con `Cache-Control: private, no-store` y sin el token. La cookie `plp_signed_in` sí la puede leer un script previo al render, porque solo indica si hay sesión.

### Guardas de `proxy.ts`

`proxy.ts` (raíz del repositorio) se ejecuta antes de la página. Su función es filtrar con la cookie, no decidir la sesión: la cookie puede estar caducada, por eso la página vuelve a comprobarla con la API.

```ts title="proxy.ts" {5-6}
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname === ADMIN_PATH_PREFIX || pathname.startsWith(`${ADMIN_PATH_PREFIX}/`)) {
    if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();
    return NextResponse.redirect(new URL(loginHref(`${pathname}${search}`), request.url));
  }
```

El `matcher` limita el proxy a las rutas que lo necesitan:

```ts title="proxy.ts" {2}
export const config = {
  matcher: ["/quiero-vender/paso/:step*", "/admin/:path*", "/auth/login", "/auth/forgot-password", "/auth/reset-password"],
};
```

La página de perfil es el ejemplo de la segunda barrera. Si la cookie existe pero la sesión ya no es válida, la página redirige a `/api/auth/expired`:

```tsx title="app/(admin)/admin/perfil/page.tsx" {2,4}
  const session = await readSession();
  if (!session) redirect(loginHref(PROFILE_PATH));
  // ...
    redirect(`${EXPIRED_ENDPOINT}?${RETURN_URL_PARAM}=${encodeURIComponent(PROFILE_PATH)}`);
```

### Redirección segura tras el login

Un `returnUrl` solo se acepta si es una ruta del mismo origen. Cualquier otra cosa, incluidas las rutas `//host` y las que contienen barras invertidas o caracteres de control, se descarta:

```ts title="core/auth/return-url.ts" {2-5}
export function safeReturnUrl(value: string | null | undefined): string | null {
  if (!value || value.length > MAX_RETURN_URL_LENGTH) return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null;
  if (CONTROL_CHARACTERS.test(value) || value.includes("\\")) return null;
  if (isAuthPath(value)) return null;
  return value;
}
```

### CSRF y Server Actions

Las Server Actions usan `POST`, y el navegador no las ejecuta desde un formulario de otro sitio. La documentación de Next.js describe dos comprobaciones: el `Origin` de la petición debe coincidir con el `Host` (o con `X-Forwarded-Host`), y las cookies se envían con `SameSite` (el valor por defecto en navegadores modernos). Las cookies de este proyecto usan `sameSite: "lax"`.

El proyecto añade una validación propia. Como una Server Action es un endpoint público, cada una vuelve a validar su entrada con el esquema de Zod, aunque el formulario ya lo haya hecho. Ver [Estado y datos](/docs/arquitectura/estado-y-datos).

**Dato a comprobar en despliegue.** `next.config.ts` no define `serverActions.allowedOrigins`. Si un proxy o un CDN cambia el `Host` que ve Next, la comprobación de origen puede rechazar las acciones. Confírmalo en el entorno real antes de cambiar la configuración.

### Sanitización del contenido enriquecido

El CMS devuelve HTML (textos de "Quiénes somos", términos, preguntas frecuentes, artículos del blog). Ese HTML pasa por una lista blanca antes de llegar a `dangerouslySetInnerHTML`:

```ts title="core/sanitize-rich-text.ts" {19-21}
const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "p",
    "br",
    "span",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "ul",
    "ol",
    "li",
    "blockquote",
    "a",
  ],
  // `rel` and `target` must be allowed or the filter would drop the values
  // that `transformTags` below sets on every link.
  allowedAttributes: { a: ["href", "rel", "target"] },
  allowedSchemes: ["http", "https", "mailto"],
  allowProtocolRelative: false,
```

Los estilos en línea y las clases se eliminan a propósito. Cada enlace recibe `rel="noopener noreferrer"`, y `target` solo sobrevive como `_blank`.

Hay tres funciones públicas: `sanitizeRichText`, `sanitizeArticleHtml` y `sanitizeDocumentHtml`. Todas son solo de servidor (`import "server-only"`). El texto de las preguntas frecuentes y de otros bloques se pasa a texto plano con una lista vacía de etiquetas, para los datos estructurados.

Los datos estructurados (JSON-LD) se serializan con `serializeJsonLd`, que escapa el carácter `<` para que el JSON no pueda cerrar la etiqueta `<script>`:

```ts title="core/json-ld.ts" {2}
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
```

Los otros usos de `dangerouslySetInnerHTML` (scripts de GTM, la pista de sesión de la cabecera y el script de la pasarela) reciben HTML construido con constantes del propio proyecto, no con datos del usuario.

### reCAPTCHA

El widget se carga en el cliente y el formulario guarda el token en el campo `recaptcha`. El botón de envío se activa solo cuando el token existe:

```tsx title="features/auth/components/login-form.tsx" {4-5}
            <Recaptcha
              ref={recaptchaRef}
              className="min-h-[78px]"
              onChange={(token) =>
                setValue("recaptcha", token ?? "", { shouldValidate: true, shouldDirty: true })
              }
            />
```

El token es de un solo uso, así que tras un error el formulario lo reinicia (`recaptchaRef.current?.reset()`). La acción de login reenvía el token a la API con `POST /auth/` (`core/auth/api.ts`). **La verificación del token la hace la API**; el código del front end no la comprueba. La clave pública del widget viene de `NEXT_PUBLIC_RECAPTCHA_SITE_KEY`; si falta, el componente usa una constante de respaldo (`DEFAULT_SITE_KEY`). Una clave de sitio es pública por diseño.

### Secretos y variables de entorno

Las variables con prefijo `NEXT_PUBLIC_` se incrustan en el JavaScript del navegador durante el build. Por eso no deben contener secretos. Las que sí lo son no llevan ese prefijo y se leen solo en el servidor.

| Variable | Tipo | Comprobación en código |
|---|---|---|
| `REVALIDATE_SECRET` | Secreto | Debe tener al menos 32 caracteres; si no, el endpoint de revalidación falla cerrado |
| `VISANET_MERCHANT_ID` y `VISANET_SCRIPT_URL` | Servidor | Solo se leen en un módulo `server-only` |
| `SENTRY_DSN` | Servidor | Lectura en `sentry.server.config.ts` |
| `NEXT_PUBLIC_API_URL` | Público | Base de la API; el navegador no la necesita para llamar al BFF |
| `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` | Público | Clave pública de reCAPTCHA, diseñada para estar en el cliente |

La comparación del secreto de revalidación usa un hash SHA-256 de ambos lados y `timingSafeEqual`, así la longitud no se filtra:

```ts title="features/revalidation/auth.ts" {16}
const BEARER = /^Bearer (.+)$/;

function digest(value: string): Buffer {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

/**
 * `Authorization: Bearer <secret>` check (research R5). Both sides are hashed to
 * 32 bytes first, so `timingSafeEqual` never sees different lengths and never
 * sees the raw secret length.
 */
export function isAuthorized(header: string | null, secret: string): boolean {
  if (header === null) return false;
  const match = BEARER.exec(header);
  if (match === null) return false;
  return crypto.timingSafeEqual(digest(match[1]), digest(secret));
}
```

El módulo de la pasarela de pago lee sus valores solo en el servidor, y acepta el script únicamente si viene de un dominio de confianza y por HTTPS:

```ts title="features/recharge-balance/lib/gateway-config.ts" {2-3}
export function getGatewayConfig(): GatewayConfig | null {
  const merchantId = process.env.VISANET_MERCHANT_ID || process.env.NEXT_PUBLIC_VISANET_MERCHANT_ID || "";
  const scriptUrl = process.env.VISANET_SCRIPT_URL || process.env.NEXT_PUBLIC_VISANET_SCRIPT_URL || "";
  if (!/^\d{6,12}$/.test(merchantId) || !trusted(scriptUrl)) return null;
  return { merchantId, scriptUrl, logoUrl: GATEWAY_LOGO_PATH };
}
```

Hay 44 archivos con `import "server-only"`. Esa importación hace que el build falle si un componente de cliente intenta importar un módulo de servidor.

### Cabeceras HTTP

En el repositorio no hay `headers()` en `next.config.ts`, ni el proxy añade cabeceras. Por tanto **no hay Content-Security-Policy, Strict-Transport-Security ni X-Frame-Options definidas en el código**. Si la infraestructura no las añade, habría que definirlas. Esto es una observación sobre el código; no se ha verificado el despliegue.

## Hazlo / Evítalo

| Hazlo | Evítalo |
|---|---|
| Leer el token con `readSession()` solo en código de servidor. | Pasar el token como prop a un componente de cliente o guardarlo en `localStorage`. |
| Validar con Zod dentro de cada Server Action. | Confiar en que el formulario ya validó. |
| Sanitizar el HTML del CMS antes de pasarlo a `dangerouslySetInnerHTML`. | Insertar HTML de la API sin pasar por `sanitizeRichText`. |
| Usar `NEXT_PUBLIC_` solo para valores que pueden ser públicos. | Poner un secreto en una variable `NEXT_PUBLIC_`. |
| Añadir `import "server-only"` a módulos con secretos. | Dejar un módulo con secretos sin esa protección. |
| Validar un `returnUrl` con `safeReturnUrl`. | Redirigir a un valor de la URL sin validar. |
| Devolver códigos de error sin detalles de la API. | Reenviar el cuerpo de error de la API al navegador. |

## Errores comunes

- **Un secreto aparece en el bundle del navegador.** Se usó un prefijo `NEXT_PUBLIC_` para una variable que solo debe leer el servidor. Renómbrala sin prefijo y léela desde un módulo `server-only`.
- **Un enlace de contenido abre una página externa sin protección.** Se añadió `target="_blank"` sin `rel`. La lista blanca ya añade `rel="noopener noreferrer"`, pero solo si el HTML pasa por `sanitizeRichText`.
- **Una Server Action funciona en local y falla tras el proxy.** La comprobación de origen compara con el `Host` recibido. Revisa `serverActions.allowedOrigins` y las cabeceras `X-Forwarded-Host`.
- **El botón de login se activa, pero la API rechaza el captcha.** Como el token es de un solo uso, un intento fallido necesita un nuevo token. El formulario lo reinicia; si no lo hace, revisa `recaptchaRef`.
- **Un usuario con sesión caducada sigue viendo `/admin`.** El proxy solo comprueba que la cookie existe. La página debe llamar a `readSession()` y, si el token ya no vale, redirigir a `/api/auth/expired`.

## Pasos siguientes

- [Autenticación y sesión](/docs/arquitectura/autenticacion-sesion): el ciclo completo de la sesión.
- [Manejo de errores](/docs/arquitectura/manejo-de-errores): qué se devuelve cuando algo falla.
- [Variables de entorno](/docs/inicio/variables-de-entorno): la lista completa de variables y dónde se usan.
- [Observabilidad y analítica](/docs/arquitectura/observabilidad-y-analitica): dónde se registran los eventos de seguridad.
