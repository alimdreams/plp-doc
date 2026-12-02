# Contract: auth API (server-to-server)

Base: `NEXT_PUBLIC_API_URL` (`https://api.pasalaposta.com/api`). Only called
from the server, and only when `AUTH_API_MODE=live`; otherwise the mock
backend answers (research R5). Every request uses `cache: "no-store"`.

## 1. `POST /auth/` — login

Request (Angular `authService.login(form.getRawValue())`):

```json
{ "email": "<alias or email>", "password": "<password>", "recaptcha": "<token>" }
```

200 (fields used; Angular also reads `email`, `first_name`, `last_name`,
`birth_date`, `cell_phone`, `occupation`, `missing_fields`):

```json
{ "access_token": "…", "user_alias": "postor", "user_code": 100001, "avatar": null }
```

400: `{ "<field>": ["message"] }` (observed: `{ "recaptcha": ["Este campo es requerido."] }`).
The first message is shown. Other statuses → "Error al procesar datos".

## 2. `GET /billing/balance/` — balance

Header `Authorization: Bearer <token>`. 200 `{ "available": 1234.5 }`
(number or numeric string). 401/403 → session invalidated.

## 3. `GET /auth/logout/` — logout

Header `Authorization: Bearer <token>`. Result ignored.

## 4. `POST /password_reset/` — forgot password

`{ "email": "<lowercased>" }`. 2xx → thanks. 400 with `email` → thanks.
400 otherwise → `message` or generic. Else generic.

## 5. `POST /password_reset/confirm/` — reset password

`{ "token": "…", "password": "…", "confirm_password": "…" }`. 2xx → thanks.
400 → first message. Else generic.

## 6. `GET /api/auth/session` (this app's Route Handler)

`Cache-Control: private, no-store`. Never returns the token.

```json
{ "status": "guest" }
{ "status": "authenticated", "user": { "alias": "postor", "code": "100001", "avatarUrl": null }, "balance": 1234.5 }
```

Side effects: deletes both cookies when the session cookie is unreadable,
the balance answers 401/403, or only the hint cookie is present.
