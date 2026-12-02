# Contract: auth pages and header

| Route | Rendering | Title | Robots |
|---|---|---|---|
| `/auth/login` | static | `Iniciar sesión \| Pasa La Posta` | index; canonical + OG |
| `/auth/forgot-password` | static | `Recuperar contraseña \| Pasa La Posta` | index; canonical + OG |
| `/auth/forgot-password/gracias` | static | `Recuperar contraseña - Gracias \| Pasa La Posta` | noindex |
| `/auth/reset-password` | dynamic (`searchParams`) | `Reestablecer contraseña \| Pasa La Posta` | noindex |
| `/auth/reset-password/gracias` | static | `Reestablecer contraseña - Gracias \| Pasa La Posta` | noindex |

Descriptions: login "Subasta online en Perú de carros, camiones, chatarra,
maquinaria pesada, etc." (Angular `auth` route data); forgot/reset
"Bienvenido a Pasa La Posta! La Mejor plataforma de subastas online de
carros, camiones, chatarra, maquinaria pesada, etc.".

Redirects (`next.config.ts`, 307): `/ingresar` → `/auth/login`; `/auth` →
`/auth/login`; `/auth/:slug` (not `login|forgot-password|reset-password`) →
`/auth/login`.

Proxy (`proxy.ts`): with `plp_session`, `/auth/login`,
`/auth/forgot-password`, `/auth/reset-password` → `/` (307).

## Copy

| Element | Text |
|---|---|
| Login title | "Bienvenido" / "a **Pasa la Posta**" |
| Login subtitle | "Inicia sesión en tu cuenta" |
| Identifier label | "Seudónimo / correo electrónico" |
| Password label | "Contraseña" (hint `n / 32`) |
| Buttons | "Iniciar sesión" / "Procesando..." |
| Links | "¿Olvidaste tu contraseña?", "¿No tienes una cuenta?" + "Regístrate" |
| Forgot | "Recuperar contraseña", "Enviar", "Iniciar sesión" |
| Reset | "Cambiar contraseña", "Nueva contraseña", "Confirmar contraseña" (hints `n / 10`), "Guardar cambios", "Iniciar sesión" |
| Header | "<alias> \| <code>", "Saldo USD <n>" |
| Menu | Mi perfil, Mis estado de cuenta, Recargar saldo, Recuperar saldo, Facturación, Mis subastas, Mis favoritos, "Cerrar sesión" |
| Tooltip | "No tienes saldo." / "Recarga aquí." |
