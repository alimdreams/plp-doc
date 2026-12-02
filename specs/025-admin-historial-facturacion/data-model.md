# Data Model: Historial de facturación

## 1. Wire shape (upstream, lenient)

`GET /billing/invoices/?page=N[&search=Q]` (Bearer):

| Wire field | Notes |
|---|---|
| `count` | rows overall; derived when missing |
| `next` | non-empty string means "another page exists"; never followed |
| `results` | array (missing or not an array = error) |
| `results[].number` | string or number -> string; else `""` |
| `results[].description` | string; else `""` |
| `results[].date` | string as received; else `""` |
| `results[].amount` | number or decimal string; else `null` |
| `results[].file` | URL string; validated (data-model §3); anything else `null` |

Errors: 401/403 = unauthorized; 404 on `page > 1` = out of range; anything else = error.

## 2. Domain types (`features/billing-history/types.ts`)

- `Invoice` `{ id: string, number: string, description: string (raw text), descriptionHtml: string (sanitised), date: string, amount: number | null, documentUrl: string | null }` (`id` = `${page}-${index}`, never shown)
- `InvoicesPage` `{ invoices: Invoice[], count: number, page: number, hasNext: boolean }`
- `InvoicesQuery` `{ page: number (>= 1), search: string (trimmed, <= 100) }`
- `BillingData` `{ query, invoices: SectionState<InvoicesPage> }`
- `BillingLoadResult` = `{ status: "success"; data } | { status: "unauthorized" }`
- `MoreInvoicesResult` = `{ ok: true; invoices: Invoice[]; hasNext: boolean } | { ok: false; kind: "unauthenticated" | "unknown" }`

## 3. Document URL rules (`resolveDocumentUrl`)

Accepted: absolute `https:` URL, <= 2048 chars, no credentials, default port, hostname `pasalaposta.com`, `*.pasalaposta.com` or `plp-statics.s3.amazonaws.com`. In non-live mode also `^/mock/billing/[a-z0-9-]+\.pdf$`. Everything else (`http:`, `javascript:`, `data:`, relative, other hosts, look-alikes such as `evilpasalaposta.com`, non-strings, empty) -> `null`.

## 4. Query parsing

Same as 022 (`page` `^[1-9][0-9]{0,5}$` else 1; `search` trimmed, <= 100; arrays -> first item); `billingHref({page, search})` -> `/admin/historial-facturacion[?page=N][&search=Q]`.

## 5. States

| Surface | States |
|---|---|
| Invoices | success (rows) · empty ("No hay resultados") · error (message + "Reintentar") |
| Row link | present (valid document) · absent |
| Navigation | idle · pending (`aria-busy`, skeleton rows / "Procesando") |
| "Ver más" | idle · loading · hidden |
