import { describe, it, expect } from "vitest";
import type { Event, Photo } from "@/lib/types";
import { countFilenameTitles, isFilenameTitle, readableTitle, withReadableTitles } from "@/lib/photoTitle";

const photo = (title: string): Photo => ({ title, story: "", src: `/gallery/x/${title}.webp` });
const event = (title: string, titles: string[]): Event =>
  ({ slug: "x", title, photos: titles.map(photo) }) as unknown as Event;

// The series rule from PhotoGrid / EventPage: a title ending in a number joins a series
const SERIES = /\s+(?:[IVXLCDM]+|\d+)$/;
const seriesKey = (title: string) => {
  const m = title.match(SERIES);
  return m ? title.slice(0, m.index).trim() : null;
};

describe("file-name titles", () => {
  it("spots names a camera or upload gave", () => {
    for (const t of ["IMG_6331", "IMG 6331", "DSC01234", "DSCF0042", "_MG_1234", "PXL_20261204_101010", "Screenshot 2026", "lwisl1zl62ke3h2fadxz", "12", "photo.JPG", "", "  "]) {
      expect(isFilenameTitle(t), t).toBe(true);
    }
  });

  it("spots the event's own name plus a counter", () => {
    expect(isFilenameTitle("KLP48 Performance Day 2 (14)", "KLP48 Performance Day 2")).toBe(true);
    expect(isFilenameTitle("KLP48 Performance Day 2", "KLP48 Performance Day 2")).toBe(true);
  });

  it("leaves real titles alone", () => {
    for (const t of ["Feni", "Feni II", "Feni (3)", "Eli & Feni", "Full Squad", "Last Bow", "@kohina_narita", "Colouring Festival Pop Ice 2026"]) {
      expect(isFilenameTitle(t, "Pop Ice Colour Fest 2026"), t).toBe(false);
    }
  });
});

describe("readable titles", () => {
  it("puts the photo number first, then the event", () => {
    expect(readableTitle(photo("IMG_6331"), "Kilau Raya MNCTV 35", 11)).toBe("Photo 12 · Kilau Raya MNCTV 35");
    expect(readableTitle(photo("Feni II"), "Kilau Raya MNCTV 35", 11)).toBe("Feni II");
  });

  it("never turns a whole event into one series", () => {
    const e = event("Quadlips Performance Day 2", ["IMG_1", "IMG_2", "IMG_3", "IMG_4"]);
    const keys = withReadableTitles(e).map((p) => seriesKey(p.title));
    // Each readable title has its own series key (if any), so none of them group together
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("keeps photos that already have a name, and counts the rest", () => {
    const e = event("Some Event", ["Feni", "IMG_2", "Some Event (3)"]);
    const shown = withReadableTitles(e);
    expect(shown[0]).toBe(e.photos[0]);
    expect(shown.map((p) => p.title)).toEqual(["Feni", "Photo 2 · Some Event", "Photo 3 · Some Event"]);
    expect(countFilenameTitles(e)).toBe(2);
  });
});
