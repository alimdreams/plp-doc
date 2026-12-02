# Visits API — owner reference

> **Changed 2026-11-30** (owner): The backend has published the visits API. **The authoritative contract is [`docs/api-visitas-subastas 2.md`](../../../docs/api-visitas-subastas%202.md)**; the live client implements it. Summary of what changed from the 2026-11-27 mock contract below:
>
> - Paths: `/api/auctions/{uid}/visits/me/`, `/availability/` and `/visits/` (trailing slash), with the auction `uid` (not the numeric id) and the query param `company_id` (not `companyId`). Bodies and responses are snake_case.
> - The backend sends no formatted labels: the front builds them from `YYYY-MM-DD` and `HH:mm`.
> - `companions[].document_type` is the id from the profile's `document_types` (never hardcoded).
> - Errors are the standard DRF bodies (`{ "detail": ... }` or `{ "<field>": [...] }`), with no `code` envelope. The mapping to internal codes is in `lib/visit-errors.ts`.
> - Retired by the backend and still used by the sealed-auction code (open item, not changed here): `available-schedules` and `visit-reservation`.
>
> The sections below are the 2026-11-27 mock contract, kept for history only.

Owner-provided contract for the auction visits API. The backend has not published it yet; `044-agendar-visitas` simulates it (constitution 2.2.0, Principle IV temporary exception). Kept verbatim in meaning, translated to English.

- **Base:** `/api/subastas/{subastaId}/visits`
- **Auth:** `Authorization: Bearer <token>`. The user comes from the token and is never sent in the body.
- **Mandatory query param on every call:** `companyId` (numeric).

## Front-end flow

1. When the auction loads, call **API 1**. On `200`, show the scheduled visit detail.
2. On `404`, call **API 2** and show the date and time selects.
3. On "Agenda tu visita", call **API 3**.

## API 1: Get my scheduled visit

`GET /api/subastas/{subastaId}/visits/me?companyId=12`

### 200

```json
{
  "visitId": "vis_01JD8X...",
  "subastaId": 63621,
  "companyId": 12,
  "location": "Cañete | CHILCA",
  "address": "Zona Industrial Pampas y Olladas-Calango Mz J Lote.1,2,3 y 4",
  "date": "2026-11-03",
  "dateLabel": "martes, 03 de noviembre",
  "time": "12:00",
  "timeLabel": "12:00 pm",
  "reference": "Altura del km. 66 Panamericana Sur.",
  "mapsUrl": "https://www.google.com/maps/@-12.5228845,-76.7221406,..."
}
```

| On-screen label | Field |
|---|---|
| Ubicación | `location` |
| Dirección | `address` |
| Fecha | `dateLabel` |
| Hora | `timeLabel` |
| Referencia | `reference` + `mapsUrl` |

### 404

```json
{ "error": { "code": "VISIT_NOT_FOUND", "message": "No scheduled visit for this auction." } }
```

## API 2: List available dates and times

`GET /api/subastas/{subastaId}/visits/availability?companyId=12`

Returns only free dates and times. A date with no free slot is not returned.

### 200

```json
{
  "subastaId": 63621,
  "companyId": 12,
  "dates": [
    {
      "date": "2026-11-03",
      "label": "martes, 03 de noviembre",
      "slots": [
        { "time": "11:00", "label": "11:00 am" },
        { "time": "11:30", "label": "11:30 am" },
        { "time": "12:30", "label": "12:30 pm" },
        { "time": "13:00", "label": "01:00 pm" },
        { "time": "13:30", "label": "01:30 pm" }
      ]
    }
  ]
}
```

## API 3: Schedule the visit

`POST /api/subastas/{subastaId}/visits?companyId=12`

### Body

```json
{
  "date": "2026-11-03",
  "time": "12:00",
  "companions": [
    { "firstName": "Juan Carlos", "lastName": "Pérez Gómez", "documentType": "DNI", "documentNumber": "45678912" },
    { "firstName": "María Elena", "lastName": "Torres Ruiz", "documentType": "CE", "documentNumber": "001234567" }
  ]
}
```

### Validation

- `date` (`YYYY-MM-DD`) and `time` (`HH:mm`, 24 h): required; the slot must be free.
- `companions`: optional, **at most 2** (0, 1 or 2). More than 2 → `422 VALIDATION_ERROR` with `details: [{ "field": "companions", "issue": "max_2" }]`.
- `firstName`, `lastName`: required, 2 to 100 characters.
- `documentType`, `documentNumber`: required; the number format depends on the type:

| `documentType` | Document | `documentNumber` | Regex |
|---|---|---|---|
| `DNI` | DNI | 8 digits | `^\d{8}$` |
| `CE` | Carnet de extranjería | 9–12 alphanumeric | `^[A-Za-z0-9]{9,12}$` |
| `PASSPORT` | Passport | 6–12 alphanumeric | `^[A-Za-z0-9]{6,12}$` |

- Documents (`documentType + documentNumber`) must not repeat among companions nor match the user's own document.
- The database keeps a unique constraint on `subastaId + date + time` (no double booking).

### 201

Same body as **API 1**.

## Errors

Common shape:

```json
{
  "error": {
    "code": "SLOT_UNAVAILABLE",
    "message": "The selected time slot is no longer available.",
    "details": [{ "field": "time", "issue": "taken" }]
  }
}
```

| HTTP | Code | When |
|---|---|---|
| 400 | `INVALID_COMPANY_ID` | `companyId` missing or invalid |
| 401 | `UNAUTHORIZED` | No token or invalid token |
| 404 | `SUBASTA_NOT_FOUND` | Auction missing or not owned by the company |
| 404 | `VISIT_NOT_FOUND` | User has no scheduled visit (API 1) |
| 409 | `SLOT_UNAVAILABLE` | Slot already taken |
| 409 | `VISIT_ALREADY_EXISTS` | User already has a visit for this auction |
| 422 | `VALIDATION_ERROR` | A body validation fails |
