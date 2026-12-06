import type { Event, Photo } from "./types";

/**
 * Many photos still carry the name their file had: "IMG_6331", an upload id
 * like "lwisl1zl62ke3h2fadxz", or "KLP48 Performance Day 2 (14)". The title
 * becomes the photo's alt text (what Google Images and screen readers get)
 * and its caption in some layouts, so those names are swapped for something
 * readable when a photo is shown: "Photo 12 · Kilau Raya MNCTV 35".
 *
 * The data itself is untouched, and a photo renamed in the admin (to a
 * member's name, say) keeps its new name. The number goes first on purpose:
 * PhotoGrid treats titles that END in a number as one series ("Feni II",
 * "Feni III"), and these made-up titles must never join up into one.
 */

const CAMERA_FILE = /^(?:IMG|DSC|DSCF|DSCN|_MG|_DSC|PXL|MVIMG|GOPR|DJI|Screenshot)[_\- ]?\d/i;
const BARE_NUMBER = /^\d+$/;
const IMAGE_EXTENSION = /\.(?:jpe?g|png|webp|heic|heif|avif|gif|tiff?|bmp)$/i;
/** Upload-service ids: lowercase letters and digits, long, with at least one digit. */
const RANDOM_ID = /^(?=[a-z0-9]*\d)[a-z0-9]{12,}$/;

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** True when a title is a leftover file name rather than words someone chose. */
export function isFilenameTitle(title: string | undefined, eventTitle?: string): boolean {
  const t = (title ?? "").trim();
  if (!t) return true;
  if (CAMERA_FILE.test(t) || BARE_NUMBER.test(t) || IMAGE_EXTENSION.test(t) || RANDOM_ID.test(t)) return true;
  if (eventTitle) {
    // The event's own name plus a counter: "KLP48 Performance Day 2 (14)"
    const counter = new RegExp(`^${escapeRegExp(eventTitle.trim())}\\s*(?:\\(\\d+\\)|\\d+)?$`, "i");
    if (counter.test(t)) return true;
  }
  return false;
}

/** A title fit to show: the photo's own, or "Photo 12 · Event title" for file names. */
export function readableTitle(photo: Photo, eventTitle: string, index: number): string {
  return isFilenameTitle(photo.title, eventTitle) ? `Photo ${index + 1} · ${eventTitle}` : photo.title;
}

/** The event's photos with every file-name title swapped for a readable one. */
export function withReadableTitles(event: Event): Photo[] {
  return event.photos.map((p, i) => {
    const title = readableTitle(p, event.title, i);
    return title === p.title ? p : { ...p, title };
  });
}

/** How many of an event's photos still have a file name for a title. */
export function countFilenameTitles(event: Event): number {
  return event.photos.filter((p) => isFilenameTitle(p.title, event.title)).length;
}
