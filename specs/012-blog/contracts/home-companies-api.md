# Contract: partner logos (`GET /home/1/`)

Consumer: `features/blog/client.ts#fetchPartnerLogos` (server only).

## Request

`GET {NEXT_PUBLIC_API_URL}/home/1/` through `@core/http-client`, with
`next: { revalidate: 3600, tags: ["blog-partner-logos"] }`. No auth.

## Response (only the part this feature reads)

```json
{
  "companies": {
    "company_title": "SUBASTA ONLINE INDIVIDUAL",
    "company_sub_title": "LOGRAMOS QUE TU NEGOCIO LLEGUE MÁS LEJOS",
    "logos": [
      { "logo": "https://plp-statics.s3.amazonaws.com/page/home/Logo_Southern_Webp.webp" }
    ]
  }
}
```

Observed 2026-09-24: 21 logos, all on `plp-statics.s3.amazonaws.com`.
`company_title`/`company_sub_title` are not shown (production shows fixed
texts).

## Mapping

| Case | Result |
|---|---|
| HTTP/network/parse failure | `{ status: "error", error }` |
| body not an object, `companies` missing, `logos` not an array | `{ status: "error" }` |
| `logos` with no non-blank string `logo` | `{ status: "empty" }` |
| otherwise | `{ status: "success", data: [{ src }] }` (trimmed, invalid items dropped, order kept) |
