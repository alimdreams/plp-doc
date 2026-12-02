# Contract: pages, params, metadata, redirects, copy (017)

> **Superseded 2026-11-24** (owner, spec 036 follow-up): an unknown/ended auction or malformed uid answers HTTP 404 via `notFound()`, no redirect to `/`.

## 1. Routes

| URL | File | Rendering | Status |
|---|---|---|---|
| `/subastas-multiples` | `app/(public)/subastas-multiples/page.tsx` | dynamic (awaits `searchParams`), Data Cache reads | 200 |
| `/subastas-multiples/{uid}` | `app/(public)/subastas-multiples/[uid]/page.tsx` | ISR: `generateStaticParams() → []`, `revalidate = 60` | 200 |
| `/subastas-multiples/{uid}` unknown (upstream 404) or non-UUID | same | `redirect("/")` | 307 |
| `/subastas-multiples/{uid}` upstream 5xx on a first render | static 500 from `app/global-error.tsx`; `[uid]/error.tsx` (re-export of 015's) in dev / client transitions | 500 |
| `/subastas-multiples/{uid}/{rest…}` | `next.config.ts` redirect `source: "/subastas-multiples/:uid/:rest+"` → `/subastas-multiples`, `permanent: false` | 307 |

No `loading.tsx`; both render inside `app/(public)/layout.tsx`. Already
in the main menu today ("Subastas Online - Múltiple", spec Assumptions —
unlike `/subastas-sobre-cerrado`); no new menu entry is added.

## 2. Query params

Identical to 015 pages §2 (`type`+`id`, `min`, `max`, `date`); every
filter link, legacy `?type=&id=` / `?date=`, "Limpiar filtro"
(`router.replace("/subastas-multiples")`) and the slider stay on
`/subastas-multiples`.

## 3. Metadata

| Route | title | description | canonical | OG | JSON-LD |
|---|---|---|---|---|---|
| `/subastas-multiples` | `Subastas Online - Múltiples \| Pasa La Posta` | `Subasta online en Perú de carros, camiones, chatarra, maquinaria pesada, etc.` | `${SITE_URL}/subastas-multiples` | `website`, `siteName: "Pasa la Posta"`, `locale: "es_PE"` | `MULTIPLE_AUCTIONS_JSON_LD` (verbatim legacy `addMultipleAuctionsSchema()`, research R7) |
| `/subastas-multiples/{uid}` | `{name} \| Subasta Online - Múltiple` | `{name}. Subastado por {company.name}.` (sentence omitted without company) | `${SITE_URL}/subastas-multiples/{uid}` | `website`, `images: [mainImage]` when present (absolute) | none |

Unknown/malformed uid → `generateMetadata` returns `{}`.

## 4. Sitemap

`app/sitemap.ts` appends `getAuctionSitemapEntries("multiple")`:
`/subastas-multiples` (`daily`, 0.8) + `/subastas-multiples/{uid}` per
current multiple auction (`daily`, 0.6). Failure → only the list entry.

## 5. Copy (verbatim production unless marked *new*)

| Element | Text |
|---|---|
| List heading / intro | `Subastas Múltiple` / 015's intro (same for every kind) |
| Card badge | `¡Empieza dentro de …!` (≥ 992px), `¡Empieza en …!` (< 992px), `¡Ya inició hace …!` (past) |
| Card | 015 card copy; only `{n} Visitas` (no `Ofertas`/`Participantes`); `Precio base {S/.\|USD} …`; favorite heart present |
| Detail header | `{n} visitas` only, button `Reservar visita` (WhatsApp link, as online) |
| Right card | `Inicia en:`, `Subasta: {date}`, `USD {base_price}` (**no** preceding label — production hard-codes USD unlabelled here, spec Assumptions), `{fee} del precio adjudicado`, `Garantía USD …`, favorite heart |
| Participate (*new copy string, same wording as production*) | `Participar Ahora` |
| Favorite alerts | 015's `No se pudo actualizar tus favoritos.` (`AUCTION_COPY.favoritesError`, reused) |

No sealed-style form, confirmation, sent/closed/suspended/winner copy, no
reservation dialog copy — none of that UI exists for this kind (spec
FR-009).

## 6. Outbound links

| Link | Target |
|---|---|
| Card image / `Participar` | `/subastas-multiples/{uid}` (`<Link>`) |
| Guest heart / guest "Participar Ahora" | `/auth/login` (014 previous-URL tracker returns to the same page) |
| Logged-in "Participar Ahora" | `/sala-subasta-multiple/{company.slug}` (plain `<a>`, no prefetch — unmigrated, resolves to the site's not-found page, FR-014) |
| "Reservar visita" | `https://wa.me/51965942141`, `target="_blank"`, `rel="noopener noreferrer"` (015 default, reused unchanged) |
