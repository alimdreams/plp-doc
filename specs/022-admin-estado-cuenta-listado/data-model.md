# Data Model: Mi estado de cuenta

## 1. Wire shapes (upstream, lenient)

`GET /billing/balance/` (Bearer) — every field optional/nullable when read:

| Wire field | Notes |
|---|---|
| `countable`, `available`, `in_warranty` | number or decimal string; else `null` |
| `sanction_end` | non-empty string = suspended (printed as received); else `null` |
| `is_sanctioned` | ignored here (015 uses it) |

`GET /billing/operations/?page=N[&search=Q]` (Bearer):

| Wire field | Notes |
|---|---|
| `count` | number of rows overall; derived when missing |
| `next` | non-empty string means "there is another page"; the URL itself is never followed |
| `results` | array (missing or not an array = error); each item below |
| `results[].number` | string or number → string; else `""` |
| `results[].description` | HTML string → sanitised; else `""` |
| `results[].date` | string as received; else `""` |
| `results[].amount` | number or decimal string; else `null` |

Errors: `403/401` = unauthorized; `404` on `page > 1` = out of range; anything else = error.

## 2. Domain types (`features/account-statement/types.ts`)

- `Operation` `{ id: string, number: string, description: string (sanitised HTML), date: string, amount: number | null }` (`id` = `${page}-${index}`, a stable React key, never shown)
- `OperationsPage` `{ operations: Operation[], count: number, page: number, hasNext: boolean }`
- `BalanceSummary` `{ countable: number | null, available: number | null, inWarranty: number | null, sanctionEnd: string | null }`
- `StatementQuery` `{ page: number (>= 1), search: string (trimmed, <= 100) }`
- `StatementData` `{ query: StatementQuery, balance: BalanceSummary | null, operations: SectionState<OperationsPage> }`
- `StatementLoadResult` = `{ status: "success"; data: StatementData } | { status: "unauthorized" }`
- `MoreOperationsResult` = `{ ok: true; operations: Operation[]; hasNext: boolean } | { ok: false; kind: "unauthenticated" | "unknown" }`

## 3. Query parsing (`parseStatementQuery`)

| Input | Result |
|---|---|
| `page` matching `^[1-9][0-9]{0,5}$` | that integer |
| any other `page` (letters, 0, negative, decimals, empty, > 6 digits, array → first item) | `1` |
| `search` string | trimmed, cut to 100 chars; array → first item; missing → `""` |

`statementHref({page, search})` → `/admin/estado-cuenta/listado` plus `?page=N` only when `page > 1` and `search=` only when non-empty (URL-encoded); page first.

## 4. States

| Surface | States |
|---|---|
| Operations | `success` (rows) · `empty` (no rows: "No hay resultados") · `error` (message + "Reintentar") |
| Balance | values · `null` (chips `USD --`, no sanction bar) |
| Navigation | idle · pending (`aria-busy`, skeleton rows on the table / "Procesando" on cards) |
| "Ver más" | idle · loading (spinner, presses ignored) · hidden (no next page) |

## 5. Mock fixtures (`mocks/fixtures.ts`)

- Default / per-user tokens: 75 operations, newest first: number `F001-00075` … `F001-00001`; description alternates `<b>Recarga</b> de saldo con tarjeta` / `Garantía de la subasta #<n>` / `Devolución de garantía<br>Subasta #<n>`; date `DD/MM/2026` descending; amount alternates decimal strings and numbers with positive and negative values. Balance `{countable: 1500.5, available: 1234.5, in_warranty: 300}`.
- `mock-token-zero-balance`: no operations, balances `0`. `mock-token-sanctioned`: default list, `sanction_end: "31/12/2026"`. `mock-token-company`: 4 operations. `mock-token-expired` and unknown: 403.
- Search: case-insensitive substring over `number`, description text and `date`; `error-servidor` → 500; a page beyond the last → 404.
