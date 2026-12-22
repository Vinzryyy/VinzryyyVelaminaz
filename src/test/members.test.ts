import { describe, it, expect } from "vitest";
import type { Event, Photo } from "@/lib/types";
import { getMember, getMembers, memberCover, memberSlug, namePhotos, namesInPhoto, namesInPhotos, namesInTitle, type Member } from "@/lib/members";
import { events as siteEvents } from "@/content/events";
import { todaysFrames } from "@/content/todaysFrames";

const photo = (title: string, extra: Partial<Photo> = {}): Photo => ({ title, story: "", src: `/g/${title}.webp`, ...extra });
const event = (slug: string, group: string, photos: Photo[]): Event =>
  ({ slug, title: slug, group, photos }) as unknown as Event;

describe("names in titles", () => {
  it("reads one or more names, without series counters", () => {
    expect(namesInTitle("Feni")).toEqual(["Feni"]);
    expect(namesInTitle("Feni II")).toEqual(["Feni"]);
    expect(namesInTitle("Feni (3)")).toEqual(["Feni"]);
    expect(namesInTitle("Feni 2")).toEqual(["Feni"]);
    expect(namesInTitle("Eli & Feni")).toEqual(["Eli", "Feni"]);
    expect(namesInTitle("Mashiro & Feni I")).toEqual(["Mashiro", "Feni"]);
    expect(namesInTitle("Feni and Muthe")).toEqual(["Feni", "Muthe"]);
  });

  it("ignores things that aren't people", () => {
    for (const t of ["Full Squad", "Full Team", "Last Bow", "KLP48", "KLP48 Theatre", "Jkt48", "MC", "@kohina_narita", "IMG_6331", "", "Hands in the Air", "Pout", "Smile", "Wink"]) {
      expect(namesInTitle(t), t).toEqual([]);
    }
  });

  it("falls back to the sequence name, but never reads a file name", () => {
    expect(namesInPhoto(photo("IMG_1", { sequence: "Fiony" }))).toEqual(["Fiony"]);
    expect(namesInPhoto(photo("KLP48 Day 2 (3)"), "KLP48 Day 2")).toEqual([]);
  });
});

describe("member pages", () => {
  const events = [
    event("a", "JKT48", [photo("Feni"), photo("Feni II"), photo("Eli & Feni"), photo("IMG_9"), photo("Feni III", { src: undefined })]),
    event("b", "JKT48", [photo("Eli")]),
    event("c", "Quadlips", [photo("Feni (1)"), photo("Cole")]),
  ];

  it("keeps one page per name, with every group the member is photographed with", () => {
    const members = getMembers(events);
    const feni = getMember(events, "feni");
    expect(feni?.photos).toHaveLength(4); // the photo without an image is skipped
    expect(feni?.groups).toEqual(["JKT48", "Quadlips"]); // latest event's group first
    expect(feni?.eventCount).toBe(2);
    expect(members[0].slug).toBe("feni"); // most photographed first
  });

  it("counts events and remembers where each photo sits", () => {
    const eli = getMember(events, "eli");
    expect(eli?.eventCount).toBe(2);
    expect(eli?.photos.map((p) => [p.event.slug, p.index])).toEqual([["a", 2], ["b", 0]]);
  });

  it("makes simple slugs", () => {
    expect(memberSlug("Feni")).toBe("feni");
    expect(memberSlug("O'Neil")).toBe("o-neil");
  });

  it("gives every member on the site a unique page", () => {
    const members = getMembers(siteEvents);
    expect(members.length).toBeGreaterThan(0);
    expect(new Set(members.map((m) => m.slug)).size).toBe(members.length);
    for (const m of members) expect(m.name, m.slug).toMatch(/[a-z]/);
  });
});

describe("the photo on a member's card", () => {
  const [pickedA, pickedB, pickedC] = todaysFrames;
  const entry = (src: string, title: string, shape: "wide" | "tall") => ({
    photo: photo(title, { src, ...(shape === "wide" ? { width: 1920, height: 1280 } : { width: 1280, height: 1920 }) }),
    event: event("a", "JKT48", []),
    index: 0,
  });
  const member = (...photos: Member["photos"]): Member => ({ name: "Feni", slug: "feni", photos, groups: [], eventCount: 1 });

  const collage = entry("/g/collage.webp", "Feni (1)", "tall");
  const pair = entry(pickedA, "Eli & Feni", "tall");
  const wide = entry(pickedB, "Feni (2)", "wide");
  const tall = entry(pickedC, "Feni (3)", "tall");

  it("is a hand-picked one of them alone, upright if there is one", () => {
    expect(memberCover(member(collage, pair, wide, tall))).toBe(tall);
    expect(memberCover(member(collage, pair, wide))).toBe(wide);
  });

  it("falls back to their first upright photo, then to their first", () => {
    const first = entry("/g/first.webp", "Feni (4)", "wide");
    expect(memberCover(member(first, collage))).toBe(collage);
    expect(memberCover(member(first))).toBe(first);
  });
});

describe("naming photos in the admin", () => {
  const photos = [photo("IMG_1"), photo("Feni (2)"), photo("IMG_3"), photo("IMG_4"), photo("Eli")];

  it("numbers on from the event's own titles, in grid order, and leaves the rest alone", () => {
    const named = namePhotos(photos, new Set([3, 0]), "  Feni ");
    expect(named.map((p) => p.title)).toEqual(["Feni (3)", "Feni (2)", "IMG_3", "Feni (4)", "Eli"]);
    expect(named[2]).toBe(photos[2]);
    expect(namePhotos(photos, new Set([0]), "   ")).toBe(photos);
  });

  it("puts the photos on the member pages, two people included", () => {
    const named = namePhotos(photos, new Set([0, 2]), "Eli & Feni");
    expect(named[0].title).toBe("Eli & Feni (1)");
    expect(named[2].title).toBe("Eli & Feni (2)");
    const evs = [event("ev", "JKT48", named)];
    expect(getMember(evs, "feni")?.photos.map((p) => p.index)).toEqual([0, 1, 2]);
    expect(getMember(evs, "eli")?.photos.map((p) => p.index)).toEqual([0, 2, 4]);
  });

  it("keeps the event page layout: a (n) title is not read as a filmstrip series", () => {
    // PhotoGrid's own rule (see PhotoGrid.tsx): a bare number or numeral at the end makes a series
    const ROMAN = /\s+(?:[IVXLCDM]+|\d+)$/;
    for (const p of namePhotos(photos, new Set([0, 2, 3]), "Feni")) expect(ROMAN.test(p.title), p.title).toBe(false);
  });

  it("offers the names already in the event, most photographed first", () => {
    expect(namesInPhotos([photo("Eli"), photo("Feni (1)"), photo("Feni (2)"), photo("IMG_9"), photo("Eli & Feni")])).toEqual([
      "Feni",
      "Eli",
    ]);
  });
});
