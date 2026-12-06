/**
 * Where each character of the name seal goes. Shared by the SVG seal
 * (components/Hanko.tsx) and the canvas one drawn into wallpapers and
 * omikuji slips (lib/hankoCanvas.ts), so both look the same.
 *
 * Seals read like vertical Japanese: top to bottom, right column first.
 * Positions are in seal units, where one character cell is 100 × 100.
 */

export const CELL = 100;
export const PAD = 16;
export const FONT_SIZE = 80;

const SMALL_KANA = new Set([..."ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ"]);
/** Characters that turn sideways in vertical writing (the long-vowel bar, dashes). */
const ROTATED = new Set([..."ー－—〜～"]);

export interface SealGlyph {
  ch: string;
  /** Centre of the character. */
  x: number;
  y: number;
  /** Degrees: 90 for "ー", which stands up in vertical writing. */
  rotate: number;
}

export interface SealLayout {
  width: number;
  height: number;
  glyphs: SealGlyph[];
}

export function sealLayout(text: string): SealLayout {
  const chars = [...text.trim()];
  const n = Math.max(chars.length, 1);
  const rows = n <= 3 ? n : n === 4 ? 2 : 3;
  const cols = Math.ceil(n / rows);
  const width = cols * CELL + PAD * 2;
  const height = rows * CELL + PAD * 2;

  const glyphs = chars.map((ch, i) => {
    const col = Math.floor(i / rows); // 0 = rightmost column
    const row = i % rows;
    let x = width - PAD - (col + 0.5) * CELL;
    let y = PAD + (row + 0.5) * CELL;
    // Small kana sit in the upper right of their cell in vertical writing
    if (SMALL_KANA.has(ch)) {
      x += CELL * 0.2;
      y -= CELL * 0.2;
    }
    return { ch, x, y, rotate: ROTATED.has(ch) ? 90 : 0 };
  });

  return { width, height, glyphs };
}
