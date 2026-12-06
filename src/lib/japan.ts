/**
 * The Japanese side of the site in one place: the season (and what falls from
 * the sky), traditional month names, the Reiwa year, the name seal, and a
 * glossary so every kanji drawn big also gets its reading and meaning.
 * Most visitors read Indonesian or English, and kanji without a meaning
 * would be decoration only.
 *
 * Every Japanese character in this file is also put in the brush-font subset
 * by vite.config.ts, so anything drawn in `font-brush` must come from here
 * (or from an event's tateText, which is collected too).
 */

/* ── Seasons ───────────────────────────────────────────────────── */

export type Season = "spring" | "summer" | "autumn" | "winter";

export interface SeasonInfo {
  kanji: string;
  reading: string;
  english: string;
  /** What drifts across the page this season. */
  effect: string;
  effectKanji: string;
  effectReading: string;
}

export const SEASONS: Record<Season, SeasonInfo> = {
  spring: { kanji: "春", reading: "haru", english: "Spring", effect: "cherry blossom", effectKanji: "桜", effectReading: "sakura" },
  summer: { kanji: "夏", reading: "natsu", english: "Summer", effect: "fireflies", effectKanji: "蛍", effectReading: "hotaru" },
  autumn: { kanji: "秋", reading: "aki", english: "Autumn", effect: "maple leaves", effectKanji: "紅葉", effectReading: "momiji" },
  winter: { kanji: "冬", reading: "fuyu", english: "Winter", effect: "snow", effectKanji: "雪", effectReading: "yuki" },
};

export function isSeason(value: unknown): value is Season {
  return value === "spring" || value === "summer" || value === "autumn" || value === "winter";
}

/** Japan's seasons by month: Mar–May spring, Jun–Aug summer, Sep–Nov autumn, Dec–Feb winter. */
export function seasonOf(date: Date): Season {
  const m = date.getMonth();
  if (m >= 2 && m <= 4) return "spring";
  if (m >= 5 && m <= 7) return "summer";
  if (m >= 8 && m <= 10) return "autumn";
  return "winter";
}

/** Today's season, unless the URL asks for another one (`?season=spring`) to preview it. */
export function currentSeason(
  search: string = typeof window === "undefined" ? "" : window.location.search,
  now: Date = new Date(),
): Season {
  const asked = new URLSearchParams(search).get("season");
  return isSeason(asked) ? asked : seasonOf(now);
}

/* ── Months and years ──────────────────────────────────────────── */

/** Traditional month names (和風月名), January first. */
export const MONTHS: { kanji: string; reading: string }[] = [
  { kanji: "睦月", reading: "Mutsuki" },
  { kanji: "如月", reading: "Kisaragi" },
  { kanji: "弥生", reading: "Yayoi" },
  { kanji: "卯月", reading: "Uzuki" },
  { kanji: "皐月", reading: "Satsuki" },
  { kanji: "水無月", reading: "Minazuki" },
  { kanji: "文月", reading: "Fumizuki" },
  { kanji: "葉月", reading: "Hazuki" },
  { kanji: "長月", reading: "Nagatsuki" },
  { kanji: "神無月", reading: "Kannazuki" },
  { kanji: "霜月", reading: "Shimotsuki" },
  { kanji: "師走", reading: "Shiwasu" },
];

export function monthOf(date: Date): { kanji: string; reading: string } {
  return MONTHS[date.getMonth()];
}

const DIGITS = ["〇", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
const UNITS: [number, string][] = [[1000, "千"], [100, "百"], [10, "十"]];

/**
 * Kanji numerals the way they're read aloud: 16 → 十六, 831 → 八百三十一.
 * (data.ts's toKanji writes digit by digit instead, 831 → 八三一.)
 * Whole numbers from 0 to 9999.
 */
export function toTraditionalKanji(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 9999) return "?";
  if (n === 0) return DIGITS[0];
  let out = "";
  let rest = n;
  for (const [value, unit] of UNITS) {
    const count = Math.floor(rest / value);
    if (count > 0) out += (count === 1 ? "" : DIGITS[count]) + unit;
    rest %= value;
  }
  if (rest > 0) out += DIGITS[rest];
  return out;
}

/** The reverse: 十六 → 16, 八百三十一 → 831. Null when it isn't a kanji number. */
export function fromTraditionalKanji(text: string): number | null {
  if (!text || !/^[〇一二三四五六七八九十百千]+$/.test(text)) return null;
  let total = 0;
  let pending = 0;
  for (const ch of text) {
    const digit = DIGITS.indexOf(ch);
    if (digit >= 0) {
      pending = digit;
      continue;
    }
    const unit = UNITS.find(([, u]) => u === ch);
    if (!unit) return null;
    total += (pending || 1) * unit[0];
    pending = 0;
  }
  return total + pending;
}

/** Reiwa era year: 2019 is 令和元年, 2026 is 令和八年. Empty before 2019. */
export function reiwaYear(year: number): string {
  const n = year - 2018;
  if (n < 1) return "";
  return `令和${n === 1 ? "元" : toTraditionalKanji(n)}年`;
}

/* ── Glossary ──────────────────────────────────────────────────── */

export interface GlossaryEntry {
  reading: string;
  meaning: string;
}

/** Every Japanese word the site shows big, with how to say it and what it means. */
export const GLOSSARY: Record<string, GlossaryEntry> = {
  写真記録: { reading: "shashin kiroku", meaning: "a record in photographs" },
  自己紹介: { reading: "jiko shōkai", meaning: "about me" },
  厳選: { reading: "gensen", meaning: "hand-picked" },
  全巻: { reading: "zenkan", meaning: "every volume" },
  連絡: { reading: "renraku", meaning: "get in touch" },
  今日の一枚: { reading: "kyō no ichimai", meaning: "today's frame" },
  一覧: { reading: "ichiran", meaning: "every frame" },
  推し: { reading: "oshi", meaning: "the member you cheer for" },
  おみくじ: { reading: "omikuji", meaning: "a fortune slip" },
  壁紙: { reading: "kabegami", meaning: "wallpaper" },
  枠: { reading: "waku", meaning: "frames" },
  舞台: { reading: "butai", meaning: "stage" },
  縁: { reading: "en", meaning: "bond" },
  街: { reading: "machi", meaning: "street" },
  空港: { reading: "kūkō", meaning: "airport" },
  侍: { reading: "samurai", meaning: "samurai" },
  桜: { reading: "sakura", meaning: "cherry blossom" },
};

export function gloss(word: string): GlossaryEntry | undefined {
  return GLOSSARY[word.trim()];
}

/** "zenkan · every volume" for a glossary word, or nothing. */
export function glossCaption(word: string): string | undefined {
  const g = gloss(word);
  return g ? `${g.reading} · ${g.meaning}` : undefined;
}

/* ── Volume labels ("第十六巻 · 縁") ─────────────────────────────── */

export interface VolumeLabel {
  /** "第十六巻", or "" when the label has no volume. */
  volumeKanji: string;
  /** 16, or null. */
  volume: number | null;
  /** "縁", the kind of event. */
  theme: string;
  themeGloss?: GlossaryEntry;
}

/** Splits an event's tateText into its volume number and theme. */
export function parseVolumeLabel(tateText: string | undefined): VolumeLabel | null {
  const text = (tateText ?? "").trim();
  if (!text) return null;
  const [first, ...rest] = text.split(/\s*[·・]\s*/);
  const match = first.match(/^第(.+)巻$/);
  if (!match) {
    return { volumeKanji: "", volume: null, theme: text, themeGloss: gloss(text) };
  }
  const theme = rest.join(" · ");
  return {
    volumeKanji: first,
    volume: fromTraditionalKanji(match[1]),
    theme,
    themeGloss: theme ? gloss(theme) : undefined,
  };
}

/** "Vol. 16 · en — bond" for the caption under a volume label. */
export function describeVolume(label: VolumeLabel): string {
  const parts: string[] = [];
  if (label.volume != null) parts.push(`Vol. ${label.volume}`);
  if (label.themeGloss) parts.push(`${label.themeGloss.reading} — ${label.themeGloss.meaning}`);
  return parts.join(" · ");
}

/* ── Name seal (落款) ───────────────────────────────────────────── */

/**
 * The text on the red name seal, read top to bottom, right column first.
 * Vinzryyy in katakana. Change it here and the seal, the opening stamp,
 * wallpapers and omikuji slips all follow.
 */
export const SEAL_TEXT = "ヴィンズリー";

/** Written under the seal for people who can't read katakana. */
export const SEAL_READING = "Vinzurī";
