import { describe, it, expect } from "vitest";
import type { Event, Photo } from "@/lib/types";
import { dayKey, frameOfTheDay, getAllFrames, hashString, seededRandom, type FrameRef } from "@/lib/frames";
import { masonry } from "@/lib/masonry";
import { events as publishedEvents } from "@/content/events";
import { todaysFrames } from "@/content/todaysFrames";
import { isFilenameTitle } from "@/lib/photoTitle";

const photo = (title: string, extra: Partial<Photo> = {}): Photo => ({ title, story: "", src: `/g/${title}.webp`, width: 1280, height: 1920, ...extra });
const event = (slug: string, photos: Photo[]): Event => ({ slug, title: slug, photos }) as unknown as Event;

describe("all frames", () => {
  it("lists every photo with an image, with readable titles", () => {
    const events = [event("one", [photo("Feni"), photo("IMG_2"), photo("x", { src: undefined })]), event("two", [photo("Eli")])];
    const frames = getAllFrames(events);
    expect(frames.map((f) => [f.event.slug, f.index, f.photo.title])).toEqual([
      ["one", 0, "Feni"],
      ["one", 1, "Photo 2 · one"],
      ["two", 0, "Eli"],
    ]);
    expect(getAllFrames(events)).toBe(frames); // cached for the same list
  });
});

describe("days", () => {
  it("uses the date in Jakarta (WIB, UTC+7)", () => {
    expect(dayKey(new Date("2026-12-04T16:59:00Z"))).toBe("2026-12-04"); // 23:59 WIB
    expect(dayKey(new Date("2026-12-04T17:00:00Z"))).toBe("2026-12-05"); // 00:00 WIB
  });
});

describe("repeatable randomness", () => {
  it("hashes the FNV-1a way", () => {
    expect(hashString("")).toBe(0x811c9dc5);
    expect(hashString("a")).toBe(0xe40c292c);
  });

  it("gives the same sequence for the same seed", () => {
    const a = seededRandom(42);
    const b = seededRandom(42);
    const seqA = Array.from({ length: 5 }, a);
    expect(Array.from({ length: 5 }, b)).toEqual(seqA);
    for (const n of seqA) {
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);
    }
    expect(Array.from({ length: 5 }, seededRandom(43))).not.toEqual(seqA);
  });
});

describe("today's frame", () => {
  const frames: FrameRef[] = getAllFrames([event("e", Array.from({ length: 40 }, (_, i) => photo(`P${i}`)))]);

  it("is the same all day and changes over the days", () => {
    expect(frameOfTheDay(frames, "2026-12-04")).toBe(frameOfTheDay(frames, "2026-12-04"));
    const month = new Set(Array.from({ length: 30 }, (_, d) => frameOfTheDay(frames, `2026-12-${String(d + 1).padStart(2, "0")}`)));
    expect(month.size).toBeGreaterThan(10);
  });

  it("prefers photos with a known size, and copes with none", () => {
    const mixed = getAllFrames([event("m", [photo("A", { width: undefined, height: undefined }), photo("B")])]);
    for (let d = 1; d <= 20; d++) expect(frameOfTheDay(mixed, `2026-01-${d}`)?.photo.title).toBe("B");
    expect(frameOfTheDay([], "2026-12-04")).toBeUndefined();
  });
});

describe("today's frame picks", () => {
  const all = getAllFrames(publishedEvents);
  const picked = all.filter((f) => todaysFrames.includes(f.photo.src!));

  it("are all in the archive, once each, with a real title", () => {
    expect(new Set(todaysFrames).size).toBe(todaysFrames.length);
    expect(picked.map((f) => f.photo.src).sort()).toEqual([...todaysFrames].sort());
    const originals = picked.map((f) => f.event.photos[f.index]);
    expect(originals.filter((p, i) => isFilenameTitle(p.title, picked[i].event.title))).toEqual([]);
  });

  it("each get a day before any comes back", () => {
    const start = Date.parse("2026-12-22");
    const shown = todaysFrames.map((_, d) => frameOfTheDay(all, new Date(start + d * 86_400_000).toISOString().slice(0, 10))?.photo.src);
    expect(new Set(shown).size).toBe(todaysFrames.length);
  });
});

describe("photo wall columns", () => {
  const frames = getAllFrames([
    event("w", Array.from({ length: 120 }, (_, i) => photo(`W${i}`, i % 3 === 0 ? { width: 1920, height: 1280 } : {}))),
  ]);

  it("doesn't move photos already placed when more load", () => {
    const first = masonry(frames.slice(0, 48), 4);
    const more = masonry(frames.slice(0, 96), 4);
    first.forEach((column, c) => expect(more[c].slice(0, column.length)).toEqual(column));
  });

  it("places every photo exactly once", () => {
    const placed = masonry(frames, 3).flat().map((p) => p.at).sort((a, b) => a - b);
    expect(placed).toEqual(frames.map((_, i) => i));
  });
});
