import { describe, it, expect } from "vitest";
import type { Event, Photo } from "@/lib/types";
import { getAllFrames } from "@/lib/frames";
import { drawFortune, hasDrawnToday, markDrawn, RANKS, TOPICS, visitorSeed, type FortuneRank } from "@/lib/omikuji";

const photo = (title: string): Photo => ({ title, story: "", src: `/g/${title}.webp`, width: 1280, height: 1920 });
const frames = getAllFrames([
  { slug: "a", title: "A", group: "JKT48", photos: [photo("IMG_1"), photo("Feni"), photo("IMG_3")] } as unknown as Event,
  { slug: "b", title: "B", group: "Quadlips", photos: [photo("Full Squad"), photo("Mashiro & Cole")] } as unknown as Event,
]);

describe("ranks", () => {
  it("weights add up to 100", () => {
    expect(Object.values(RANKS).reduce((n, r) => n + r.weight, 0)).toBe(100);
  });

  it("come out about as often as their weights say", () => {
    const counts: Record<string, number> = {};
    const draws = 6000;
    for (let seed = 0; seed < draws; seed++) {
      const r = drawFortune(frames, seed, "2026-12-04").rank;
      counts[r] = (counts[r] ?? 0) + 1;
    }
    for (const [rank, info] of Object.entries(RANKS)) {
      const share = ((counts[rank] ?? 0) / draws) * 100;
      expect(share, rank).toBeGreaterThan(info.weight - 3);
      expect(share, rank).toBeLessThan(info.weight + 3);
    }
  });
});

describe("drawing a slip", () => {
  it("gives the same slip for the same visitor and day", () => {
    expect(drawFortune(frames, 7, "2026-12-04")).toEqual(drawFortune(frames, 7, "2026-12-04"));
  });

  it("gives a different slip on other days", () => {
    const ranks = new Set<FortuneRank>();
    const numbers = new Set<number>();
    for (let d = 1; d <= 30; d++) {
      const f = drawFortune(frames, 7, `2026-12-${String(d).padStart(2, "0")}`);
      ranks.add(f.rank);
      numbers.add(f.number);
    }
    expect(ranks.size).toBeGreaterThan(2);
    expect(numbers.size).toBeGreaterThan(15);
  });

  it("fills every topic, numbers the slip and names a lucky oshi", () => {
    for (let seed = 0; seed < 50; seed++) {
      const f = drawFortune(frames, seed, "2026-12-04");
      expect(f.lines.map((l) => l.topic)).toEqual(TOPICS);
      for (const l of f.lines) expect(l.text.length).toBeGreaterThan(0);
      expect(f.number).toBeGreaterThanOrEqual(1);
      expect(f.number).toBeLessThanOrEqual(100);
      expect(f.numberKanji).toMatch(/^第[一二三四五六七八九十百]+番$/);
      // Photos naming a member win, so there is always an oshi here
      expect(["feni", "mashiro", "cole"]).toContain(f.oshi?.slug);
      expect(f.frame?.photo.title).not.toMatch(/^IMG/);
    }
  });

  it("still works with no photos", () => {
    const f = drawFortune([], 1, "2026-12-04");
    expect(f.frame).toBeUndefined();
    expect(f.oshi).toBeUndefined();
  });
});

describe("one slip a day", () => {
  it("remembers today's draw and this browser's seed", () => {
    expect(hasDrawnToday("2026-12-04")).toBe(false);
    markDrawn("2026-12-04");
    expect(hasDrawnToday("2026-12-04")).toBe(true);
    expect(hasDrawnToday("2026-12-05")).toBe(false);
    expect(visitorSeed()).toBe(visitorSeed());
  });
});
