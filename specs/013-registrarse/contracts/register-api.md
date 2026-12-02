# Contract: registration API

Base: `NEXT_PUBLIC_API_URL` (`https://api.pasalaposta.com/api`). Called only
from the Next.js server (`@core/http-client`).

## §1 `GET /register-page/1/`

Read 2026-09-24 (abridged):

```json
{
  "page_title": "Registrate",
  "register_title": "Regístrate en Pasa la Posta",
  "register_sub_title": "Únete sin pagar nada. ¡El registro es gratis!",
  "thanks1_title": "¡ACTIVA TU CUENTA!",
  "thanks1_description": "<p>Gracias por registrarte en Pasa La Posta&reg;.</p>\r\n<p>Recibir&aacute;s un correo de bienvenida para activar tu cuenta,</p>\r\n<p>Recuerda revisar tambi&eacute;n en tu bandeja de \"correos no deseados\" o \"spam\".</p>",
  "thanks2_title": "¡ACTIVA TU CUENTA!",
  "thanks2_description": "(same as thanks1_description)",
  "document_types": [{"id":1,"name":"DNI"},{"id":3,"name":"Pasaporte"},{"id":4,"name":"Carnet de extranjería"},{"id":5,"name":"Otro"}],
  "register": { "register_title": "…", "register_sub_title": "…", "register_button_text": "¡Regístrate!", "register_button_url": "https://www.pasalaposta.com/registrarse" }
}
```

Fetch: `next: { revalidate: 3600, tags: ["register-content"] }`.

## §2 `GET /occupations/`

```json
[{"id":7,"name":"Administrador"},{"id":1,"name":"Arquitecto"},{"id":5,"name":"Comerciante"},{"id":15,"name":"Contador"},{"id":10,"name":"Docente"},{"id":11,"name":"Docente"},{"id":2,"name":"Empresario"},{"id":4,"name":"Ingeniero"},{"id":6,"name":"Mecanico"},{"id":14,"name":"Médico"},{"id":13,"name":"Militar"},{"id":3,"name":"Otro"},{"id":12,"name":"Policia"},{"id":8,"name":"Publicista"},{"id":9,"name":"Secretaria"}]
```

Fetch: `next: { revalidate: 3600, tags: ["register-occupations"] }`.

## §3 `POST /users/` (never called outside production)

Body (natural person, "Otro" occupation):

```json
{
  "first_name": "Ana", "last_name": "Pérez", "document_type": 1,
  "document_number": "45678912", "email": "ana@example.com",
  "birth_date": "1990-12-31", "cell_phone": "987654321", "occupation": 3,
  "occupation_other": "Piloto", "user_alias": "ana perez",
  "password": "secreto1", "terms_conditions": true,
  "recaptcha": "<token>", "person_type": 1
}
```

Company: adds `business_name`, `business_number` (11 digits, string),
`business_address` before `terms_conditions`, and `person_type: 2`.

Responses: 2xx → success. 400 → `{ field: string[] | string }`; the first
message is shown (`firstErrorMessage`). Anything else / network → "Error al
procesar datos".

## §4 Mock backend (`REGISTER_SUBMIT_MODE` ≠ `live`)

| Email | Answer |
|---|---|
| `rechazo@pasalaposta.test` | 400 `{ "email": ["Introduzca una dirección de correo electrónico válida."] }` |
| `error@pasalaposta.test` | 500 |
| anything else | 201 `{}` |
