# Data Model: Auction Detail Image Gallery (045)

**Date**: 2026-11-27 | **Spec**: [spec.md](./spec.md) | **Research**: [research.md](./research.md)

No remote data changes. The gallery receives `images: string[]` and `name: string` from `AuctionDetail`, as today. The types below are UI-only.

## 1. Bento layout (`features/auctions/lib/gallery-layout.ts`)

```ts
export type BentoVariant = "single" | "pair" | "trio" | "quad" | "full";

export interface BentoTile {
  /** 0-based position in `images`. */
  index: number;
  /** Tailwind grid placement, e.g. "col-span-2 row-span-2". Static strings (Tailwind must see them). */
  placement: string;
  /** True only on the first photo (eager + high priority). */
  hero: boolean;
}

export interface BentoLayout {
  variant: BentoVariant;
  tiles: BentoTile[];   // 1..5 tiles
  /** Photos not shown in the grid (`count − 5`, never negative); > 0 puts "+N fotos" on the last tile. */
  hiddenCount: number;
}

export function bentoLayout(count: number): BentoLayout | null; // null when count <= 0
```

Placement table: [research.md](./research.md) R3.

## 2. Viewer state (`features/auctions/hooks/use-gallery-lightbox.ts`)

```ts
export type LightboxState =
  | { status: "closed" }
  | { status: "open"; index: number };

export interface GalleryLightboxControl {
  state: LightboxState;
  /** True once the viewer was opened at least once: the lazy chunk stays mounted after that. */
  hasOpened: boolean;
  /** Ref handed to the dialog's `finalFocus`; set to the element that opened the viewer. */
  returnFocusRef: React.RefObject<HTMLElement | null>;
  openAt(index: number, trigger: HTMLElement | null): void;
  close(): void;
}
```

`openAt` clamps `index` into `0..count-1`. An explicit union, not an `open` boolean plus a loose index (constitution IV).

## 3. Viewer props (`GalleryLightbox`)

```ts
export interface GalleryLightboxProps {
  images: string[];
  name: string;
  open: boolean;
  /** 0-based photo shown when the viewer opens. */
  initialIndex: number;
  onOpenChange(open: boolean): void;
  returnFocusRef?: React.RefObject<HTMLElement | null>;
}
```

Inside the viewer: `activeIndex: number` (from Swiper `onSlideChange` → `activeIndex`), used for the counter and `aria-current` on thumbs.

## 4. Mobile carousel

`activeIndex: number` from `scrollLeft / clientWidth`, rounded and clamped. Initial value `0` (server HTML shows "1 / N").
