import { dayKey, hashString, seededRandom, type FrameRef } from "@/lib/frames";
import { namesInPhoto, memberSlug } from "@/lib/members";
import { toTraditionalKanji } from "@/lib/japan";

/**
 * おみくじ: one fortune slip a day, as at a shrine. The slip is decided by
 * the day and a random number kept in this browser, so it stays the same all
 * day (reloads included) and differs from other visitors'. It comes with a
 * photo, preferring photos of a named member so the slip can say who the
 * lucky oshi is.
 *
 * Every Japanese character here is drawn in the brush font, which is
 * subset from this file by vite.config.ts.
 */

/** Written down the front of the shrine's wooden box. */
export const BOX_LABEL = "御神籤";
/** Day of the month on the slip: 四日. */
export const DAY_MARK = "日";
/** "Today's oshi" line on the slip. */
export const LUCKY_OSHI = "今日の推し";

export type FortuneRank = "daikichi" | "chukichi" | "shokichi" | "kichi" | "suekichi";

export interface RankInfo {
  kanji: string;
  reading: string;
  english: string;
  /** Out of 100. */
  weight: number;
}

export const RANKS: Record<FortuneRank, RankInfo> = {
  daikichi: { kanji: "大吉", reading: "daikichi", english: "Great blessing", weight: 16 },
  chukichi: { kanji: "中吉", reading: "chūkichi", english: "Middle blessing", weight: 22 },
  shokichi: { kanji: "小吉", reading: "shōkichi", english: "Small blessing", weight: 22 },
  kichi: { kanji: "吉", reading: "kichi", english: "Blessing", weight: 25 },
  suekichi: { kanji: "末吉", reading: "suekichi", english: "Blessing yet to come", weight: 15 },
};

const RANK_ORDER: FortuneRank[] = ["daikichi", "chukichi", "shokichi", "kichi", "suekichi"];

export interface FortuneTopic {
  kanji: string;
  reading: string;
  english: string;
}

/** The lines on the slip, like the 願望 / 待人 lines on a shrine's omikuji. */
export const TOPICS: FortuneTopic[] = [
  { kanji: "願望", reading: "ganbō", english: "Wishes" },
  { kanji: "推し", reading: "oshi", english: "Your oshi" },
  { kanji: "座席", reading: "zaseki", english: "Seats" },
  { kanji: "待人", reading: "machibito", english: "The one you wait for" },
];

/** What each topic says, per rank. Two options each, so slips vary. */
const SAYINGS: Record<FortuneRank, string[][]> = {
  daikichi: [
    ["Granted. Ask boldly.", "Everything lines up today."],
    ["Eye contact from the stage. You'll know.", "Your name gets read out."],
    ["Front block. Charge your lightstick.", "The lottery picks you first."],
    ["Comes sooner than you think.", "Already on the way."],
  ],
  chukichi: [
    ["Most of it comes true.", "Yes, with a little patience."],
    ["A wave at the high-touch line.", "A smile meant for your side of the hall."],
    ["Good view from the middle rows.", "Second round of the lottery is yours."],
    ["Arrives after the encore.", "Turns up with good news."],
  ],
  shokichi: [
    ["Small steps, then yes.", "Half now, half later."],
    ["A smile in your photo set.", "One good frame is all it takes."],
    ["Back rows, but a clear view.", "A seat by the aisle."],
    ["Late, but worth the wait.", "Comes with the next announcement."],
  ],
  kichi: [
    ["Steady luck. Keep going.", "Ask once more."],
    ["Your oshi trends today.", "A new photo set worth saving."],
    ["The lottery luck holds.", "Standing room, close to the front."],
    ["News from far away.", "A message you didn't expect."],
  ],
  suekichi: [
    ["Luck grows later. Be patient.", "Not today. Soon."],
    ["Save your energy for the next show.", "Rewatch the last stream tonight."],
    ["Try the next lottery round.", "The seat you get is the right one."],
    ["Comes next season.", "Wait by the stage door. Or don't."],
  ],
};

export interface Fortune {
  day: string;
  rank: FortuneRank;
  /** Stick number: 第十七番. */
  number: number;
  numberKanji: string;
  lines: { topic: FortuneTopic; text: string }[];
  frame?: FrameRef;
  /** The lucky oshi, when the photo's title names one. */
  oshi?: { name: string; slug: string };
}

const SEED_KEY = "vinzryyy-omikuji-seed";
const DRAWN_KEY = "vinzryyy-omikuji-drawn";

/** This browser's own random number, made once. */
export function visitorSeed(): number {
  try {
    const saved = localStorage.getItem(SEED_KEY);
    if (saved && /^\d+$/.test(saved)) return Number(saved);
    const seed = Math.floor(Math.random() * 2 ** 31);
    localStorage.setItem(SEED_KEY, String(seed));
    return seed;
  } catch {
    return 1;
  }
}

/** Whether today's slip has been drawn in this browser. */
export function hasDrawnToday(day: string = dayKey()): boolean {
  try {
    return localStorage.getItem(DRAWN_KEY) === day;
  } catch {
    return false;
  }
}

export function markDrawn(day: string = dayKey()) {
  try {
    localStorage.setItem(DRAWN_KEY, day);
  } catch { /* private mode: the slip just won't be remembered */ }
}

function pickRank(random: () => number): FortuneRank {
  let roll = random() * 100;
  for (const rank of RANK_ORDER) {
    roll -= RANKS[rank].weight;
    if (roll < 0) return rank;
  }
  return "kichi";
}

/** Today's slip for this seed. Pure: same day, seed and photos give the same slip. */
export function drawFortune(frames: FrameRef[], seed: number, day: string = dayKey()): Fortune {
  const random = seededRandom(hashString(`omikuji:${day}:${seed}`));
  const rank = pickRank(random);
  const number = 1 + Math.floor(random() * 100);
  const lines = TOPICS.map((topic, i) => {
    const options = SAYINGS[rank][i];
    return { topic, text: options[Math.floor(random() * options.length)] };
  });

  // Prefer a photo of a named member, so the slip has a lucky oshi
  const named = frames.filter((f) => namesInPhoto(f.photo, f.event.title).length > 0);
  const pool = named.length > 0 ? named : frames;
  const frame = pool.length > 0 ? pool[Math.floor(random() * pool.length)] : undefined;
  const names = frame ? namesInPhoto(frame.photo, frame.event.title) : [];
  const oshiName = names.length > 0 ? names[Math.floor(random() * names.length)] : undefined;

  return {
    day,
    rank,
    number,
    numberKanji: `第${toTraditionalKanji(number)}番`,
    lines,
    frame,
    oshi: oshiName ? { name: oshiName, slug: memberSlug(oshiName) } : undefined,
  };
}
