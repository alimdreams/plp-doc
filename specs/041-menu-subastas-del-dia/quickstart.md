# Quickstart: Validate Hidden "Subastas del día"

## Prerequisites

- Dependencies installed (`npm install`).
- A dev server on `http://localhost:3000` (`npm run dev`) for the browser check.

## 1. Static checks and tests

```bash
npx vitest run features/layout features/auctions app
npx tsc --noEmit
npx eslint features/layout features/auctions app
```

## 2. Browser check

1. Check today's collection:
   `curl -s http://localhost:3000/subastas-del-dia` and look for "No hay resultados". That text means the collection
   is empty right now.
2. At 1440×900 on `/`, click "Vehículos" and list its entries. "Subastas del día" appears only when the collection has
   auctions.
3. At 375×812 on `/`, open the hamburger menu, tap "Vehículos" and list its entries. The same rule applies.
4. The entries must match the collection state from step 1.

Checked on 2026-11-25 with Playwright (Chrome channel), see tasks.md T016.
