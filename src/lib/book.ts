import type { Photo } from "./types";

/** The measurements of the photo book (components/BookPages.tsx). */

export interface BookSize {
  /** One page. An open book is two of them side by side. */
  pageW: number;
  pageH: number;
  /** Phones: one page at a time, photo above, words below. */
  single: boolean;
}

/** White around an upright photo, as a share of the page's width. */
const MARGIN = 0.055;

/** The book that fits in a space: 3:2 when open, like most of the photos. */
export function bookSize(w: number, h: number): BookSize {
  if (w < 700 && h > w) {
    const pageW = Math.round(w);
    return { pageW, pageH: Math.round(Math.min(h, pageW * 1.8)), single: true };
  }
  const pageW = Math.floor(Math.min(w / 2, (h * 3) / 4));
  return { pageW, pageH: Math.round((pageW * 4) / 3), single: false };
}

/** Wide enough to run across both pages. */
export const isSpread = (ratio: number) => ratio >= 1.15;

/** Where the photo lies in the open book (or on the phone page), in pixels. */
export function photoBox(photo: Photo, { pageW, pageH, single }: BookSize) {
  const ratio = (photo.width ?? 3) / (photo.height ?? 2);
  const fit = (x: number, y: number, w: number, h: number) => {
    const width = Math.min(w, h * ratio);
    const height = width / ratio;
    return { left: x + (w - width) / 2, top: y + (h - height) / 2, width, height };
  };
  if (single) {
    // Kept free below the photo: the name, two lines of story, place and date
    const words = pageW * 0.3 + 130;
    const box = fit(0, 0, pageW, pageH - words);
    return { ...box, top: box.width < pageW - 1 ? pageW * MARGIN : 0 };
  }
  if (isSpread(ratio)) {
    // Close to 3:2 it runs to the edges; the sliver this trims is under 3%
    if (Math.abs(ratio - 1.5) < 0.045) return { left: 0, top: 0, width: pageW * 2, height: pageH };
    return fit(0, 0, pageW * 2, pageH);
  }
  const m = pageW * MARGIN;
  return fit(pageW + m, m, pageW - m * 2, pageH - m * 2);
}

/** How the pages dip at the spine: softly where a photo runs across it. */
export function foldClass(photo: Photo, { single }: BookSize): string {
  if (single) return "pbook-fold-single";
  return isSpread((photo.width ?? 3) / (photo.height ?? 2)) ? "pbook-fold-photo" : "pbook-fold";
}
