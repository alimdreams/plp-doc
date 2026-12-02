# Quickstart: Auction Detail Image Gallery (045)

How to run and validate the feature. UI contract: [contracts/gallery-ui.md](./contracts/gallery-ui.md). Decisions: [research.md](./research.md).

## Prerequisites

- `pnpm install` done; `.env.local` already has `NEXT_PUBLIC_API_URL` (do not commit env files).
- The `uid` of an online auction with 6+ photos, one with exactly 1, 2, 3 and 4 photos if available, and a multiple auction `uid`.

## Run

```bash
pnpm dev
```

## Automated checks

```bash
npx vitest run features/auctions/__tests__/gallery-layout.test.ts features/auctions/__tests__/use-gallery-lightbox.test.tsx features/auctions/__tests__/gallery-bento.test.tsx features/auctions/__tests__/gallery-mobile-carousel.test.tsx features/auctions/__tests__/gallery-lightbox.test.tsx features/auctions/__tests__/gallery.test.tsx features/my-auctions/__tests__/gallery-trigger.test.tsx
npx vitest run --coverage features/auctions/__tests__/gallery    # ≥ 80 % on the new files
npx tsc --noEmit
npx eslint .
npx vitest run                                                     # full suite
pnpm test:e2e -- e2e/galeria-imagenes.spec.ts                      # against a running dev server
```

E2E input (shell only, never in files): optional `E2E_GALLERY_UID=<online uid with 6+ photos>`; without it the spec uses the first auction listed on `/subastas` (the agendar-visitas pattern) and skips the "+N fotos" assertion when that auction has 5 or fewer photos.

Find leftovers of the old gallery: `rg -n "gallery-thumbs|gallery-main|Miniatura anterior" features e2e` → no results.

## Manual scenarios

| # | Viewport | Steps | Expected |
|---|---|---|---|
| Q1 | 1440 × 900 | Open `/subastas/{uid}` (6+ photos) | Bento grid ≤ 440 px tall; hero 2×2 + 4 tiles; last tile "+N fotos"; "Ver galería (N)" bottom-right of the hero; auction name/stats above the fold |
| Q2 | 1440 | Hover a tile | Slight zoom + magnifier; with OS reduced motion on, no zoom |
| Q3 | 1440 | Press tile 3 | Lightbox "3 de N", photo 3, thumb 3 highlighted |
| Q4 | 1440 | → → ; then ← ; then Home of list via thumbs | Counter follows; at photo N "Imagen siguiente" disabled; at 1 "Imagen anterior" disabled (no loop) |
| Q5 | 1440 | Double-click the photo, drag, double-click | Zooms to ≤ 3×, pans, zooms out; next photo starts unzoomed |
| Q6 | 1440 | Esc | Closes; focus ring on tile 3 |
| Q7 | 1440 | DevTools Network, reload, open the lightbox | Before opening: no `swiper` chunk requested by the detail (hovering the gallery may prefetch it); in the lightbox only current ± 1 large photos requested |
| Q8 | 768 | Open the detail | Bento grid (gallery area ≈ 720 px) |
| Q9 | 375 | Open the detail; swipe twice | Carousel "3 / N"; tap → lightbox "3 de N"; page behind does not scroll; pinch zooms |
| Q10 | 375 | Auction with 1 photo | No counter, no "Ver galería"; tap opens lightbox without arrows/thumbs |
| Q11 | any | Counts 1/2/3/4 photos at 1440 | Layouts per research R3; no empty cell |
| Q12 | any | JavaScript disabled, reload at 1440 and 375 | Grid / carousel visible with photos; carousel scrolls sideways |
| Q13 | 1440 | `/subastas-multiples/{uid}` and a sealed detail | Same gallery |
| Q14 | any | "Mis subastas", press a card image | Lightbox "1 de N"; close → focus back on the card image |
| Q15 | any | Resize 1440 → 375 with the lightbox open | Lightbox stays open; behind it the grid swaps to the carousel |
