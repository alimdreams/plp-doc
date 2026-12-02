# Data Model: Auth — login, session and logged-in header

**Feature**: `014-auth-login`

## Cookies

| Name | Flags | Value | Lifetime |
|---|---|---|---|
| `plp_session` | `httpOnly`, `Secure` (production builds), `SameSite=Lax`, `Path=/` | base64url JSON `StoredSession` | JWT `exp` when the token decodes as a JWT, else 30 days |
| `plp_signed_in` | readable, `Secure` (production builds), `SameSite=Lax`, `Path=/` | `"1"` | same as `plp_session` |

## `core/auth` types

```ts
interface SessionUser {
  alias: string;          // user_alias
  code: string;           // String(user_code)
  avatarUrl: string | null; // avatar
}

interface StoredSession {   // cookie payload (server only)
  token: string;
  user: SessionUser;
}

type SessionView =        // GET /api/auth/session — never contains the token
  | { status: "guest" }
  | { status: "authenticated"; user: SessionUser; balance: number | null };

interface LoginCredentials { email: string; password: string; recaptcha: string }

type LoginResult =
  | { ok: true; session: StoredSession }
  | { ok: false; status: number; body?: unknown };

type BalanceResult =
  | { ok: true; available: number }
  | { ok: false; unauthorized: boolean };
```

Validation of the stored payload on decode: `token` non-empty string,
`user.alias` string, `user.code` string, `user.avatarUrl` string or null;
anything else → no session.

## `features/auth` form values

| Form | Field | Rules | Messages |
|---|---|---|---|
| Login | `email` | required (trimmed empty = empty) | red only |
| | `password` | required, ≤ 32 | red only |
| | `recaptcha` | required | "(*) Campo requerido." |
| Forgot | `email` | lowercased; required; Angular email regex | "(*) Campo requerido" / "(*) No es un correo válido" |
| Reset | `token` | required (from `?token=`) | — (button disabled) |
| | `password` | required, ≥ 6, ≤ 10 | "(*) Campo requerido." / "La contraseña debe tener al menos 6 caracteres" |
| | `confirmPassword` | required; ≥ 6 and equal | "(*) Confirmar contraseña." / "Las contraseñas no coinciden." |

Action results:

```ts
type AuthActionResult =
  | { ok: true }
  | { ok: false; kind: "validation"; message: string }
  | { ok: false; kind: "unknown" };
```

## `features/layout`

```ts
interface UserMenuItem { title: string; href: string }  // USER_MENU (7 items)
formatBalance(value: number): string // es-PE, max 3 decimals
```

Zero-balance tooltip dismissal: `localStorage["plp.balance-tooltip-dismissed"] = "1"`
(UI preference; wrapped in try/catch).
