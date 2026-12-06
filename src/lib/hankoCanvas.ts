import { SEAL_TEXT } from "@/lib/japan";
import { FONT_SIZE, sealLayout } from "@/lib/hankoLayout";

const BRUSH = "'Yuji Syuku', 'Noto Serif JP', serif";
const SHU = "#b8392b";
const WASHI = "#efe6d3";

/** Waits (briefly) for the brush font, so canvas text isn't drawn in a fallback font. */
export async function loadBrushFont(text: string): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  try {
    await Promise.race([
      document.fonts.load(`${FONT_SIZE}px 'Yuji Syuku'`, text),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  } catch { /* fall back to whatever font is there */ }
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Draws the name seal with its top-left corner at (x, y), `height` pixels
 * tall. Returns its width. Call loadBrushFont first.
 *
 * It's drawn on a canvas of its own first: the ink specks are cut out of
 * the seal, and cutting them on the target canvas would punch through the
 * photo underneath too.
 */
export function drawHanko(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
  { text = SEAL_TEXT, opacity = 1 }: { text?: string; opacity?: number } = {},
): number {
  const { width, height: h, glyphs } = sealLayout(text);
  const s = height / h;
  const seal = document.createElement("canvas");
  seal.width = Math.max(1, Math.ceil(width * s));
  seal.height = Math.max(1, Math.ceil(height));
  const c = seal.getContext("2d");
  if (!c) return 0;
  c.scale(s, s);

  c.fillStyle = SHU;
  roundRect(c, 0, 0, width, h, 12);
  c.fill();
  c.strokeStyle = WASHI;
  c.lineWidth = 4;
  roundRect(c, 8, 8, width - 16, h - 16, 6);
  c.stroke();

  c.fillStyle = WASHI;
  c.font = `${FONT_SIZE}px ${BRUSH}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (const g of glyphs) {
    c.save();
    c.translate(g.x, g.y);
    if (g.rotate) c.rotate((g.rotate * Math.PI) / 180);
    c.fillText(g.ch, 0, 0);
    c.restore();
  }

  // A few specks where the ink didn't take, so it reads as pressed
  c.globalCompositeOperation = "destination-out";
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i++) {
    c.beginPath();
    c.arc(rand() * width, rand() * h, 0.6 + rand() * 1.8, 0, Math.PI * 2);
    c.fill();
  }

  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.drawImage(seal, x, y);
  ctx.restore();
  return seal.width;
}
