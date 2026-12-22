import type { Event, Photo } from "./types";
import { readableTitle } from "./photoTitle";
import { todaysFrames } from "../content/todaysFrames";

/**
 * Every photo on the site as one list, newest event first, for the
 * all-frames wall (一覧), today's frame (今日の一枚) and the omikuji.
 */

export interface FrameRef {
  /** With a readable title (see photoTitle.ts). */
  photo: Photo;
  event: Event;
  /** Position in the event's own photo list. */
  index: number;
}

let cache: { source: Event[]; frames: FrameRef[] } | undefined;

export function getAllFrames(events: Event[]): FrameRef[] {
  if (cache?.source === events) return cache.frames;
  const frames: FrameRef[] = [];
  for (const event of events) {
    event.photos.forEach((photo, index) => {
      if (!photo.src) return;
      const title = readableTitle(photo, event.title, index);
      frames.push({ photo: title === photo.title ? photo : { ...photo, title }, event, index });
    });
  }
  cache = { source: events, frames };
  return frames;
}

/* ── Day keys and repeatable randomness ────────────────────────── */

/** "2026-12-04": today's date where the site's visitors are (WIB). */
export function dayKey(date: Date = new Date(), timeZone = "Asia/Jakarta"): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

/** FNV-1a: the same text always gives the same 32-bit number. */
export function hashString(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** A small seeded random generator (mulberry32): same seed, same sequence. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PICKS = new Set(todaysFrames);

/** Days since 1970 for a "2026-12-04" key. */
function dayNumber(key: string): number {
  return Math.floor(Date.parse(key) / 86_400_000);
}

/**
 * Today's frame: the same photo for everyone all day, a new one tomorrow.
 * It goes through the hand-picked photos (content/todaysFrames.ts) in a fixed
 * shuffled order, so none comes back before all the others had their day.
 *
 * Without any picks it falls back to the whole archive. There, portrait and landscape both qualify; photos without a size are skipped
 * only when sized ones exist, so the feature box never gets a stretched guess.
 */
export function frameOfTheDay(frames: FrameRef[], key: string = dayKey()): FrameRef | undefined {
  if (frames.length === 0) return undefined;

  const picked = frames.filter((f) => f.photo.src && PICKS.has(f.photo.src));
  if (picked.length > 0) {
    const random = seededRandom(hashString("todays-frame"));
    const order = picked.map((frame) => ({ frame, at: random() })).sort((a, b) => a.at - b.at);
    return order[dayNumber(key) % order.length].frame;
  }

  const sized = frames.filter((f) => f.photo.width && f.photo.height);
  const pool = sized.length > 0 ? sized : frames;
  return pool[hashString(`frame-of-the-day:${key}`) % pool.length];
}
