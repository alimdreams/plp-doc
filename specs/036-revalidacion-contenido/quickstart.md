# Quickstart: Validating On-Demand Revalidation

## Prerequisites

- `NEXT_PUBLIC_API_URL` points at a reachable backend (no mock backends, constitution IV).
- A test secret: `export REVALIDATE_SECRET=$(node -e "console.log(require('crypto').randomBytes(36).toString('base64url'))")`
- ISR only caches in production mode. `npm run dev` cannot validate this feature.

## 1. Unit tests

```bash
npx vitest run features/revalidation shared/components shared/hooks
npx vitest run --coverage   # features/revalidation/** ≥ 80% statements/branches
npm run lint                # zero warnings
```

Expected: schema, auth, body, paths, catalog (tag parity with each feature), warm classifier, service,
handler and `RevalidateOnVisible` suites pass.

## 2. Production server

```bash
npm run build
REVALIDATE_SECRET=$REVALIDATE_SECRET PORT=3100 REVALIDATE_WARM_ORIGIN=http://127.0.0.1:3100 npm run start -- -p 3100
```

## 3. Manual flow (curl)

```bash
SITE=http://127.0.0.1:3100
H=(-H "Authorization: Bearer $REVALIDATE_SECRET" -H "Content-Type: application/json")

# Prime both pages until HIT
for p in /terminos-y-condiciones /quienes-somos; do
  for i in 1 2; do curl -s -o /dev/null -D - "$SITE$p" | rg -i x-nextjs-cache; done
done

# Invalidate terms only
curl -sS -X POST "$SITE/api/revalidate" "${H[@]}" --data '{"targets":[{"content":"terms"}]}'
# → 200, entries[0].outcome = "invalidated"

curl -s -o /dev/null -D - "$SITE/terminos-y-condiciones" | rg -i x-nextjs-cache   # MISS (fresh, blocking render)
curl -s -o /dev/null -D - "$SITE/quienes-somos"          | rg -i x-nextjs-cache   # HIT  (untouched, SC-003)

# Invalidate + warm about
curl -sS -X POST "$SITE/api/revalidate" "${H[@]}" --data '{"targets":[{"content":"about"}],"warm":true}'
# → 200, entries[0].outcome = "regenerated", pages[0].cacheStatus = "MISS"
curl -s -o /dev/null -D - "$SITE/quienes-somos" | rg -i x-nextjs-cache            # HIT (warmed entry, SC-002)

# Family-only entry with warming
curl -sS -X POST "$SITE/api/revalidate" "${H[@]}" --data '{"targets":[{"content":"auction-testimonials"}],"warm":true}'
# → entries[0].outcome = "not_warmable"
```

Server stdout shows one `revalidation.entry` JSON line per entry, with the same `requestId` as the response.

## 4. Rejections (nothing invalidated)

| Command | Expected |
|---|---|
| no `Authorization` header | 401 `unauthorized` |
| `Authorization: Bearer wrong` | 401 |
| server started without `REVALIDATE_SECRET` | 500 `misconfigured` |
| `{"targets":[{"content":"nope"}]}` | 400, issue path `targets.0.content` |
| `{"pages":["/admin/perfil"]}` | 400 |
| `{"targets":[{"content":"terms","extra":1}]}` | 400 (unknown field) |
| 51 distinct items | 400 |
| 17 KB body | 413 |
| `curl -X GET $SITE/api/revalidate` | 405, `Allow: POST` |

After each rejection, `/quienes-somos` still answers `HIT`.

## 5. Automated e2e

```bash
REVALIDATE_SECRET=$REVALIDATE_SECRET npm run test:e2e:revalidation
```

This runs `playwright.revalidation.config.ts`, which builds and starts on `:3100` and runs
`e2e/revalidation/revalidation.prod.spec.ts`, covering steps 3–4. It skips with a message when the
backend is unreachable.

## 6. Open pages (FR-018)

Open `/terminos-y-condiciones` in a browser and switch tabs for more than 60 s. On return, the network
panel shows one RSC refresh request. Scroll position and any typed input (e.g. on `/contacto`) are
preserved.
