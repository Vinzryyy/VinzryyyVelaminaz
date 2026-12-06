import { describe, it, expect } from "vitest";
import {
  currentSeason,
  describeVolume,
  fromTraditionalKanji,
  gloss,
  glossCaption,
  monthOf,
  parseVolumeLabel,
  reiwaYear,
  seasonOf,
  toTraditionalKanji,
} from "@/lib/japan";
import { events } from "@/content/events";

describe("seasons", () => {
  it("follows Japan's months", () => {
    expect(seasonOf(new Date(2026, 11, 4))).toBe("winter");
    expect(seasonOf(new Date(2027, 0, 15))).toBe("winter");
    expect(seasonOf(new Date(2027, 1, 28))).toBe("winter");
    expect(seasonOf(new Date(2027, 2, 1))).toBe("spring");
    expect(seasonOf(new Date(2027, 4, 31))).toBe("spring");
    expect(seasonOf(new Date(2027, 5, 1))).toBe("summer");
    expect(seasonOf(new Date(2027, 7, 31))).toBe("summer");
    expect(seasonOf(new Date(2027, 8, 1))).toBe("autumn");
    expect(seasonOf(new Date(2027, 10, 30))).toBe("autumn");
  });

  it("lets ?season= preview another season, and ignores nonsense", () => {
    const december = new Date(2026, 11, 4);
    expect(currentSeason("?season=spring", december)).toBe("spring");
    expect(currentSeason("?season=summer&x=1", december)).toBe("summer");
    expect(currentSeason("?season=monsoon", december)).toBe("winter");
    expect(currentSeason("", december)).toBe("winter");
  });
});

describe("calendar", () => {
  it("names the month the traditional way", () => {
    expect(monthOf(new Date(2026, 11, 4))).toEqual({ kanji: "師走", reading: "Shiwasu" });
    expect(monthOf(new Date(2027, 0, 1)).kanji).toBe("睦月");
  });

  it("counts Reiwa years, with 元年 for the first", () => {
    expect(reiwaYear(2026)).toBe("令和八年");
    expect(reiwaYear(2019)).toBe("令和元年");
    expect(reiwaYear(2030)).toBe("令和十二年");
    expect(reiwaYear(2018)).toBe("");
  });
});

describe("kanji numbers", () => {
  it("writes numbers as on the volume labels", () => {
    expect(toTraditionalKanji(0)).toBe("〇");
    expect(toTraditionalKanji(10)).toBe("十");
    expect(toTraditionalKanji(16)).toBe("十六");
    expect(toTraditionalKanji(20)).toBe("二十");
    expect(toTraditionalKanji(831)).toBe("八百三十一");
    expect(toTraditionalKanji(1000)).toBe("千");
    expect(toTraditionalKanji(2026)).toBe("二千二十六");
    expect(toTraditionalKanji(-1)).toBe("?");
    expect(toTraditionalKanji(1.5)).toBe("?");
  });

  it("reads them back", () => {
    expect(fromTraditionalKanji("十六")).toBe(16);
    expect(fromTraditionalKanji("十")).toBe(10);
    expect(fromTraditionalKanji("八百三十一")).toBe(831);
    expect(fromTraditionalKanji("abc")).toBeNull();
    expect(fromTraditionalKanji("")).toBeNull();
    for (let n = 1; n <= 9999; n += 37) expect(fromTraditionalKanji(toTraditionalKanji(n))).toBe(n);
  });
});

describe("volume labels", () => {
  it("splits a label into volume and theme", () => {
    const label = parseVolumeLabel("第十六巻 · 縁");
    expect(label).toMatchObject({ volumeKanji: "第十六巻", volume: 16, theme: "縁" });
    expect(label && describeVolume(label)).toBe("Vol. 16 · en — bond");
  });

  it("copes with a label that is only a theme, or nothing", () => {
    expect(parseVolumeLabel("舞台")).toMatchObject({ volumeKanji: "", volume: null, theme: "舞台" });
    expect(parseVolumeLabel("")).toBeNull();
    expect(parseVolumeLabel(undefined)).toBeNull();
  });

  it("can read every label on the site, and has a reading for every theme", () => {
    for (const e of events) {
      if (!e.tateText) continue;
      const label = parseVolumeLabel(e.tateText);
      expect(label?.volume, e.tateText).toBeGreaterThan(0);
      expect(label?.themeGloss, `no reading for the theme of “${e.tateText}”`).toBeDefined();
    }
  });
});

describe("glossary", () => {
  it("gives each section word a reading and meaning", () => {
    for (const word of ["自己紹介", "厳選", "全巻", "連絡", "今日の一枚", "一覧", "推し", "おみくじ", "壁紙", "枠"]) {
      expect(gloss(word), word).toBeDefined();
    }
    expect(glossCaption("全巻")).toBe("zenkan · every volume");
    expect(glossCaption("not a word")).toBeUndefined();
  });
});
