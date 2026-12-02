# Quickstart: Check Public Content Without JavaScript

## Prerequisites

- Dependencies installed (`npm install`).
- A dev server on `http://localhost:3000` (`npm run dev`). Do not run `next build` while it runs.

## 1. Static checks and tests

```bash
npx vitest run features/want-to-sell features/contact features/about features/participate "app/(public)/contacto" "app/(public)/como-participar" "app/(public)/quienes-somos" "app/(public)/quiero-vender" app
npx tsc --noEmit
npx eslint features/want-to-sell features/contact features/about features/participate "app/(public)/contacto" "app/(public)/como-participar" "app/(public)/quienes-somos" "app/(public)/quiero-vender"
fd loading.tsx "app/(public)"   # expect no output
```

## 2. Shell check with curl

Count the skeletons that appear before the first streamed segment. `0` means the content is in the initial HTML.

```bash
URL=http://localhost:3000/contacto
curl -s "$URL" | perl -0pe 's/<div hidden id="S:.*//s' | rg -o 'data-slot="skeleton"' | wc -l
curl -s "$URL" | perl -0pe 's/<div hidden id="S:.*//s' | rg -o '<h1[^>]*>[^<]*' | head -1
```

Steps 2 and 3 need the progress cookie (step 3 also the person-type cookie):

```bash
curl -s -H 'Cookie: wts_progress=1' http://localhost:3000/quiero-vender/paso/2 | perl -0pe 's/<div hidden id="S:.*//s' | rg -c 'id="wts-active-price"'
curl -s -H 'Cookie: wts_progress=2; wts_person=2' http://localhost:3000/quiero-vender/paso/3 | perl -0pe 's/<div hidden id="S:.*//s' | rg -c 'id="wts-business-name"'
```

Without a cookie, steps 2 and 3 redirect (`307`) to step 1.

## 3. Scan of every public route

Routes to check: `/`, `/subastas`, `/subastas-del-dia`, `/vehiculos-seminuevos`, `/vehiculos-siniestrados`, `/subastas-multiples`, `/subastas-sobre-cerrado`, one `/subastas/{uid}`, one `/subastas-multiples/{uid}`, `/blog`, one `/blog/{slug}`, `/preguntas-frecuentes`, `/terminos-y-condiciones`, `/politica-de-privacidad`, `/libro-de-reclamaciones`, `/apoyo-social`, `/registrarse`, `/como-participar`, `/quienes-somos`, `/contacto`, `/quiero-vender/paso/1` (and 2 and 3 with the cookies), `/auth/login`, `/auth/forgot-password`, `/auth/reset-password`, `/en-vivo/{uid}`.

For each route, the script fetches the HTML, cuts it at the first `<div hidden id="S:`, and counts `data-slot="skeleton"` and `<h1` in the rest. The script is a few lines of Python (`urllib.request` plus `re`); the scan result is in `tasks.md` T013.

## 4. Browser check with JavaScript disabled

With Playwright (Chrome channel), in a context with `javaScriptEnabled: false`:

```js
const context = await browser.newContext({ javaScriptEnabled: false });
const page = await context.newPage();
await page.goto("http://localhost:3000/contacto");
await page.screenshot({ path: "nojs-contacto.png", fullPage: true });
```

Check that the heading is visible and that the form fields are present (`#wts-name`, `#wts-email`), with no `[data-slot="skeleton"]` in the page. Repeat for `/quiero-vender/paso/1`, `/como-participar` and `/quienes-somos`. For steps 2 and 3, add the progress cookie with `context.addCookies`.

## 5. Browser check with JavaScript enabled (draft and hydration)

1. Open `/quiero-vender/paso/1`, choose "Persona Natural", click "Siguiente".
2. On step 2, check an interest, type a price and a message, click "Siguiente".
3. On step 3, type a name and an email, click "Anterior", then reload step 2: the message, the price and the checked interest are back.
4. Click "Siguiente" and reload step 3: the name and the email are back.
5. Go back to step 1, choose "Persona Jurídica", move forward to step 3 and reload: the business section is shown and the name is back.
6. The browser console has no hydration errors (`Hydration failed`, `did not match`, `hydrat`).

## 6. Browser check results (2026-11-25)

See `tasks.md` T014 and T015. Screenshots are in the session scratchpad.
