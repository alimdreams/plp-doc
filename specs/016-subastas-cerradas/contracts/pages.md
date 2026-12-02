# Contract: pages, params, metadata, redirects, copy (016)

> **Superseded 2026-11-24** (owner, spec 036 follow-up): an unknown/ended auction or malformed uid answers HTTP 404 via `notFound()`, no redirect to `/`.

## 1. Routes

| URL | File | Rendering | Status |
|---|---|---|---|
| `/subastas-sobre-cerrado` | `app/(public)/subastas-sobre-cerrado/page.tsx` | dynamic (awaits `searchParams`), Data Cache reads | 200 |
| `/subastas-sobre-cerrado/{uid}` | `app/(public)/subastas-sobre-cerrado/[uid]/page.tsx` | ISR: `generateStaticParams() → []`, `revalidate = 60` | 200 |
| `/subastas-sobre-cerrado/{uid}` unknown (upstream 404) or non-UUID | same | `redirect("/")` | 307 |
| `/subastas-sobre-cerrado/{uid}` upstream 5xx on a first render | static 500 from `app/global-error.tsx` ("No pudimos cargar esta página." + "Reintentar"); `[uid]/error.tsx` (re-export of 015's) in dev / client transitions | 500 |
| `/subastas-sobre-cerrado/{uid}/{rest…}` | `next.config.ts` redirect `source: "/subastas-sobre-cerrado/:uid/:rest+"` → `/subastas-sobre-cerrado`, `permanent: false` | 307 |

No `loading.tsx`; both render inside `app/(public)/layout.tsx`. Not added
to the main menu (spec Clarifications).

## 2. Query params

Identical to 015 pages §2 (`type`+`id`, `min`, `max`, `date`); every
filter link, "Limpiar filtro" (`router.replace("/subastas-sobre-cerrado")`)
and the slider stay on `/subastas-sobre-cerrado`.

## 3. Metadata

| Route | title | description | canonical | OG | JSON-LD |
|---|---|---|---|---|---|
| `/subastas-sobre-cerrado` | `Subastas a sobre cerrado \| Pasa La Posta` | `Subasta sobres cerrados en Perú de carros, camiones, chatarra, maquinaria pesada, etc.` | `${SITE_URL}/subastas-sobre-cerrado` | `website`, `siteName: "Pasa la Posta"`, `locale: "es_PE"` | none (FR-003) |
| `/subastas-sobre-cerrado/{uid}` | `{name} \| Subasta Online - Sobre cerrado` | `{name}. Subastado por {company.name}.` (sentence omitted without company) | `${SITE_URL}/subastas-sobre-cerrado/{uid}` | `website`, `images: [mainImage]` when present (absolute) | none |

Unknown/malformed uid → `generateMetadata` returns `{}`.

## 4. Sitemap

`app/sitemap.ts` appends `getAuctionSitemapEntries("sealed")`:
`/subastas-sobre-cerrado` (`daily`, 0.8) + `/subastas-sobre-cerrado/{uid}`
per current sealed auction (`daily`, 0.6). Failure → only the list entry.

## 5. Copy (verbatim production unless marked *new*)

| Element | Text |
|---|---|
| List heading / intro | `Subastas a sobre cerrado` / 015's intro (same for every kind) |
| Card badge | `¡Finaliza dentro de …!` (≥ 992px), `¡Finaliza en …!` (< 992px), `¡Ya inició hace …!` (past) |
| Card | 015 card copy; `Precio base {S/.\|USD} …`; no heart |
| Detail header | `{n} visitas \| {n} ofertas`, button `Reservar visita` |
| Right card | `Finaliza en:`, `Subasta: {date}`, `Precio base`, `{fee} del precio adjudicado`, `Garantía USD …`, guest button `Haz tu pre-oferta` |
| Form | legend `SUBASTA A SOBRE CERRADO`, `Realiza tu oferta a sobre cerrado con tu mejor oferta.`, `Monto a ofertar` (placeholder `0`, prefix `S/. ` / `USD `), `Comentario`, `He leído y acepto los` `términos y condiciones` `de la subasta.`, `Enviar oferta`, `(*) Campo requerido.` |
| Confirmation (*new*) | title `Confirmar oferta`, body `¿Deseas enviar tu oferta de {USD 3,200}?`, `Aceptar` / `Cancelar` |
| Sent | legend `OFERTA ENVIADA`, `¡Tu oferta se envió con éxito! Te enviaremos un correo con los detalles y pasos a seguir.` |
| Closed | `Subasta cerrada` |
| Suspended (*new layout*, production footer is empty) | `CUENTA SUSPENDIDA` — `Tu cuenta ha sido suspendida hasta el` **{sanctionEnd}** |
| Winner | `EL GANADOR DE LA SUBASTA ES`, avatar `/images/avatars/avatar.png`, `{winner}` |
| Offer alerts | `Antes de realizar una preoferta debes aceptar los términos y condiciones.`; service message; `Error al procesar datos` |
| Reservation | guest alert `Para ver los horarios disponibles debes iniciar sesión o crear una cuenta.`; title `AGENDA PARA LAS VISITAS`; link `(*) Requisitos para el ingreso a la subasta.`; `Fecha: dd/MM/yyyy`; `Desde: h:mm a - h:mm a`; `Agendado`; `NO HAY DATOS PARA MOSTRAR`; confirm `¿Estás seguro de registrar en este horario?`; `Error al procesar los datos.`; error state (*new*) `No pudimos cargar los horarios.` + `Reintentar` |
| Thank-you | `Regresar`, `VISITA RESERVADA`, `Tu visita ha sido reservada con éxito. Hemos enviado a tu correo toda la información de la visita.`, `Dirección:`, `Fecha y hora:`, `Referencia:`, `Contacto:`, `Teléfono:` |
| Requirements | `REQUERIMIENTOS` + list (015 `RequirementsDialog`) |

> **Changed 2026-11-25** (owner): the winner avatar is `/images/avatars/avatar.svg` (brand speech bubble; redesigned the same day as a smiling bidder raising a paddle), replacing `avatar.png`. See Change log.

## 6. Outbound links

| Link | Target |
|---|---|
| Card image / `Participar` | `/subastas-sobre-cerrado/{uid}` (`<Link>`) |
| Guest `Haz tu pre-oferta` | `/auth/login` (014 previous-URL tracker returns to the detail) |
| `términos y condiciones` | opens 015 `TermsDialog` with `termsHtml` |
| Map | `LocationMap` iframe of `mapUrl` (https only) |
