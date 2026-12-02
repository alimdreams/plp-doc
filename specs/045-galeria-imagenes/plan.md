# Implementation Plan: Auction Detail Image Gallery

**Branch**: `045-galeria-imagenes` (spec folder only; work stays on `main`) | **Date**: 2026-11-27 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/045-galeria-imagenes/spec.md`; owner-approved design (2026-11-27).

## Summary

Replace the detail gallery (vertical thumbs + 4:3 Swiper slider, ≈ 580 px) with:

1. **Bento grid** (gallery area ≥ 640 px): static HTML CSS grid, 4 columns (`grid-cols-[3fr_3fr_2fr_2fr]`) × 2 rows, 13:7 box capped at 440 px, hero 2×2 + up to 4 tiles, adaptive layouts for 1–4 photos, "+N fotos" overlay, "Ver galería (N)" pill. No carousel library.
2. **Mobile carousel** (< 640 px): native CSS scroll-snap, "K / N" pill, magnifier button. No carousel library; scrolls without JS.
3. **Lightbox**: full-screen base UI dialog with Swiper 14 (`Navigation`, `Keyboard`, `Zoom`, `Thumbs`, `A11y`), no loop, neighbours preloaded only, focus returned to the opener. Loaded with `next/dynamic` (`ssr: false`) on first open, prefetched on gallery intent.

The module path and signature `Gallery({ images, name })` stay, so `AuctionDetailShell` (015/016/017) needs no edit. "Mis subastas" `GalleryTrigger` opens the lightbox instead of a dialog with the old gallery.

## Technical Context

**Language/Version**: TypeScript 5 (`strict`), React 19.2, Next.js 16.3.6 App Router.

**Primary Dependencies**: `swiper` 14.2.0 (already installed; lightbox only), `@base-ui/react/dialog`, `next/image`, `next/dynamic`, `lucide-react`, Tailwind v4 (container queries). No new dependencies.

**Storage**: None.

**Testing**: Vitest + React Testing Library (jsdom), `swiper/react` and `swiper/modules` mocked in unit tests (existing pattern in `gallery.test.tsx`); Playwright + `@axe-core/playwright` for one E2E spec. Strict TDD.

**Target Platform**: Web; 375 / 768 / 1200 / 1440 px validated.

**Project Type**: Web application (single Next.js app).

**Performance Goals**: No Swiper in the detail's initial JS (SC-003); LCP unchanged (first photo eager + `fetchPriority="high"`); lightbox requests current ± 1 photos only.

**Constraints**:
- `@` alias imports only, including `vi.mock` paths (Principle VIII). Never relative imports.
- Grid and carousel visible without JavaScript (043); no `matchMedia` in render.
- Explicit union for the viewer state (Principle IV).
- `"use client"` only on `gallery.tsx`, `gallery-mobile-carousel.tsx`, `gallery-lightbox.tsx`, `gallery-lightbox-lazy.tsx`, the hook. `gallery-bento.tsx` has no directive (pure presentational; it renders inside the client `Gallery`).
- Spanish UI copy in `AUCTION_COPY.gallery`; artifacts in English.
- Do not touch `features/multiple-auction-room/*`, `auction-detail-shell.tsx` or `components/ui/dialog.tsx`.
- Never run `next build` in the main tree; never `prettier --write` whole files.

**Scale/Scope**: 1 pure lib, 1 hook, 4 components (1 rewritten, 3 new), 1 lazy wrapper, constants + index edits, 1 CSS import, 1 my-auctions component edit, 6 test files (2 updated, 4 new), 1 E2E spec.

## Constitution Check

*GATE: checked before Phase 0 and re-checked after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Fixed stack | Tailwind, base UI dialog (shadcn), Swiper already adopted (015 promotions/testimonials, 029 room); no new library | ✅ |
| II. Feature structure | All new files under `features/auctions/` (`components/detail`, `lib`, `hooks`); public surface via `features/auctions/index.ts`; kebab-case files, `use*` hook | ✅ |
| III. Server by default | The gallery was already a client component; the grid HTML is still server-rendered (client components SSR). The heavy part (lightbox) is code-split | ✅ |
| IV. Explicit states | `LightboxState` union; no remote data | ✅ |
| V. Auth | Not involved | ✅ |
| VI. Next 16 mechanics | `next/image` without deprecated `priority`; `next/dynamic` `ssr: false` inside a Client Component (lazy-loading guide) | ✅ |
| VII. Testing | Strict TDD; pure layout fn, hook, three components, trigger; E2E + axe; ≥ 80 % coverage on new files | ✅ |
| VIII. Aliases + zero warnings | `@features/...` everywhere incl. `vi.mock`; `npx eslint .` zero warnings | ✅ |
| IX. SEO | Images stay in the initial HTML with alt text; no metadata change | ✅ |

**Post-design re-check**: unchanged, all ✅.

## Project Structure

### Documentation (this feature)

```text
specs/045-galeria-imagenes/
├── spec.md
├── plan.md                 # this file
├── research.md             # R1–R10
├── data-model.md
├── quickstart.md
├── contracts/gallery-ui.md # DOM, classes, copy, behavior, test ids
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
features/auctions/
├── constants.ts                                   # + AUCTION_COPY.gallery (edit)
├── index.ts                                       # + GalleryLightbox, GalleryLightboxProps exports (edit)
├── lib/gallery-layout.ts                          # NEW bentoLayout(count)
├── hooks/use-gallery-lightbox.ts                  # NEW LightboxState + openAt/close/returnFocusRef
├── components/detail/
│   ├── gallery.tsx                                # REWRITTEN root: container, bento + carousel, lazy lightbox
│   ├── gallery-bento.tsx                          # NEW static grid
│   ├── gallery-mobile-carousel.tsx                # NEW scroll-snap carousel
│   ├── gallery-lightbox.tsx                       # NEW Swiper viewer in base UI dialog
│   └── gallery-lightbox-lazy.tsx                  # NEW next/dynamic wrapper + loadGalleryLightbox
└── __tests__/
    ├── gallery-layout.test.ts                     # NEW
    ├── use-gallery-lightbox.test.tsx              # NEW
    ├── gallery.test.tsx                           # REWRITTEN
    ├── gallery-bento.test.tsx                     # NEW
    ├── gallery-mobile-carousel.test.tsx           # NEW
    └── gallery-lightbox.test.tsx                  # NEW

features/my-auctions/components/gallery-trigger.tsx            # opens GalleryLightbox (edit)
features/my-auctions/__tests__/gallery-trigger.test.tsx        # updated
app/globals.css                                                # + @import "swiper/css/zoom";
e2e/galeria-imagenes.spec.ts                                   # NEW Playwright + axe
```

Not edited: `auction-detail-shell.tsx` (its tests mock `@features/auctions/components/detail/gallery` by path and keep working), `components/ui/dialog.tsx`, `features/multiple-auction-room/*`.

**Structure Decision**: The gallery stays in `features/auctions` (it is part of the auction detail and already exported from there). Splitting into four small components keeps each one testable and lets the lightbox be a separate chunk.

## Component Tree

```text
AuctionDetailShell (server, unchanged)
└── Gallery (client; @container/gallery; useGalleryLightbox)
    ├── GalleryBento           (≥ 640 px gallery area; static grid; tiles → openAt(i))
    ├── GalleryMobileCarousel  (< 640 px; scroll-snap; counter; → openAt(active))
    └── LazyGalleryLightbox    (mounted after first open; next/dynamic ssr:false)
        └── GalleryLightbox (DialogPrimitive + Swiper main [zoom] + Swiper thumbs)

MyAuctions card
└── GalleryTrigger (client) → GalleryLightbox (lazy, from @features/auctions)
```

## Key Design Decisions (details in research.md)

- **R2** Switch at a **640 px gallery-area container query**; both layouts in the HTML, CSS picks one (no-JS safe, no hydration flash). Tablets (≈ 720 px area) get the grid.
- **R3** Bento: `grid-cols-[3fr_3fr_2fr_2fr] grid-rows-2`, `aspect-[13/7] max-h-[440px]`, layouts 1/2/3/4/5+ from a pure `bentoLayout`.
- **R4** Mobile: **CSS scroll-snap**, not Swiper (zero library JS, works without JS).
- **R5** Lightbox: **Swiper** `Navigation`/`Keyboard`/`Zoom` (`maxRatio: 3`, `toggle`)/`Thumbs` (`autoScrollOffset: 1`)/`A11y`, `lazyPreloadPrevNext: 1`, **no loop**.
- **R6** Frame: base UI `DialogPrimitive` (controlled), `bg-black/90`, 44 px close, `finalFocus` → opener.
- **R7** **Lazy**: `next/dynamic(..., { ssr: false })`, mounted after first open, chunk prefetched on pointer/focus/touch intent.
- **R8** First photo eager + high priority in both layouts (same URL → one request); others lazy; `unoptimized` kept.

## Risks

| Risk | Mitigation |
|---|---|
| Swiper in jsdom has no layout | Unit tests mock `swiper/react`/`swiper/modules` and assert props (existing pattern); real behavior covered by E2E |
| `next/dynamic` in Vitest resolves async | Tests `await screen.findByTestId("gallery-lightbox")`; or mock `@features/auctions/components/detail/gallery-lightbox-lazy` to the real component synchronously in `gallery.test.tsx` |
| Zoom double-tap conflicts with click-to-close | No click-to-close on the photo; only backdrop/Esc/Cerrar close |
| Base UI scroll lock insufficient on iOS | Quickstart Q9 checks it; fallback = room's `documentElement.style.overflow` effect |
| "Ver galería" overlapping the "+N" tile when count = 2…5 | It sits in the hero cell (left half) for every layout with ≥ 2 photos |
| Container query unsupported | Tailwind v4 baseline browsers support `@container`; fallback is the carousel (mobile-first default), still usable |

## Open Questions for the Owner (all resolved)

1. Hover zoom-in on the grid is `scale-[1.03]`; confirm the subtle amount.
   > **Resolved 2026-11-27** (owner): keep `scale-[1.03]` (hover zoom stays at 1.03).
2. Should the single-photo case also show a "Ver imagen" pill? Planned: no pill, the whole photo is the button.
   > **Resolved 2026-11-27** (owner): no pill for a single photo; the whole photo is the button.
3. In a 4×2 grid with a 13:7 box, the hero (2×2) and the small tiles (1×1) are near-square (≈ 0.93:1), so 4:3 photos lose about 30% of their width in the grid (the lightbox shows them whole). This is inherent to the bento shape. Accept, or widen the hero with `grid-cols-[3fr_3fr_2fr_2fr]` (hero ≈ 1.12:1, tiles ≈ 0.75:1)?
   > **Resolved 2026-11-27** (owner): widen the hero with `grid-cols-[3fr_3fr_2fr_2fr]`. Measured at a 773 px gallery area (749 px of columns after the 8 px gaps, 416 px tall box): hero ≈ 457 × 416 px (≈ 1.10:1), small tiles ≈ 150 × 204 px (≈ 0.73:1). The box stays `aspect-[13/7] max-h-[440px]`, so the height is unchanged (416 px at 773 px wide, 440 px cap above that). Trade-off to know: the hero now crops a 4:3 photo by ≈ 17% of its width (was ≈ 30%), but a small tile crops ≈ 45% (was ≈ 30%).

## Complexity Tracking

No constitution violations.
