import type { Event, Photo } from "@/lib/types";
import { drawHanko, loadBrushFont } from "@/lib/hankoCanvas";
import { SEAL_TEXT } from "@/lib/japan";
import { sealLayout } from "@/lib/hankoLayout";

/**
 * Phone wallpapers (壁紙), made in the browser from the full-size photo:
 * 1080 × 2340 (19.5:9, most phones). The top third stays clear for the
 * clock; the seal and a small credit sit at the bottom.
 *
 * Portrait photos fill the screen. Landscape ones would lose most of the
 * picture to a crop, so they're shown whole across the middle over a dark,
 * blurred copy of themselves.
 */

export const WALLPAPER_WIDTH = 1080;
export const WALLPAPER_HEIGHT = 2340;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Couldn't load ${src}`));
    img.src = src;
  });
}

/** Draws `img` to cover the box, centred, nudged toward the upper part where faces usually are. */
function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, focusY = 0.4) {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (img.naturalWidth - sw) / 2;
  const sy = Math.min(Math.max(0, (img.naturalHeight - sh) * focusY), img.naturalHeight - sh);
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

export function wallpaperFileName(event: Event, index: number): string {
  return `vinzryyysaga-${event.slug}-${String(index + 1).padStart(2, "0")}-wallpaper.jpg`;
}

/** Renders the wallpaper and returns it as a JPEG. */
export async function renderWallpaper(photo: Photo, event: Event): Promise<Blob> {
  if (!photo.src) throw new Error("This photo has no image");
  const [img] = await Promise.all([loadImage(photo.src), loadBrushFont(SEAL_TEXT)]);

  const W = WALLPAPER_WIDTH;
  const H = WALLPAPER_HEIGHT;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas isn't available");

  const portrait = img.naturalHeight >= img.naturalWidth;
  if (portrait) {
    drawCover(ctx, img, 0, 0, W, H);
  } else {
    // Blurred, darkened fill, then the whole photo across the middle
    ctx.filter = "blur(48px) brightness(0.45) saturate(1.1)";
    drawCover(ctx, img, -80, -80, W + 160, H + 160, 0.5);
    ctx.filter = "none";
    const h = Math.round((W * img.naturalHeight) / img.naturalWidth);
    const y = Math.round(H * 0.5 - h * 0.35);
    ctx.shadowColor = "rgba(0,0,0,0.55)";
    ctx.shadowBlur = 40;
    ctx.drawImage(img, 0, y, W, h);
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
  }

  // Soft shade at the bottom so the seal and credit read on bright photos
  const shade = ctx.createLinearGradient(0, H * 0.72, 0, H);
  shade.addColorStop(0, "rgba(20,18,16,0)");
  shade.addColorStop(1, "rgba(20,18,16,0.65)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, H * 0.72, W, H * 0.28);

  // Seal bottom right, credit beside it
  const sealH = 132;
  const seal = sealLayout(SEAL_TEXT);
  const sealW = Math.ceil((seal.width / seal.height) * sealH);
  const margin = 64;
  const bottom = H - 150; // clear of the home-screen bar
  const drawnW = drawHanko(ctx, W - margin - sealW, bottom - sealH, sealH, { opacity: 0.92 });
  // A dark halo under the credit, for white dresses and stage lights
  ctx.shadowColor = "rgba(0,0,0,0.75)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = "rgba(240,235,228,0.9)";
  ctx.font = "500 30px 'JetBrains Mono', Menlo, monospace";
  ctx.textAlign = "right";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("VinzryyySaga", W - margin - drawnW - 24, bottom - 18);
  ctx.fillStyle = "rgba(240,235,228,0.75)";
  ctx.font = "400 24px 'JetBrains Mono', Menlo, monospace";
  ctx.fillText(event.title.length > 34 ? `${event.title.slice(0, 33)}…` : event.title, W - margin - drawnW - 24, bottom - 58);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Couldn't save the image"))), "image/jpeg", 0.92);
  });
}

/**
 * Gives the wallpaper to the visitor: the share sheet on phones (where
 * "Save Image" puts it straight in the photo library), a download elsewhere.
 */
export async function saveWallpaper(photo: Photo, event: Event, index: number): Promise<"shared" | "downloaded"> {
  const blob = await renderWallpaper(photo, event);
  const name = wallpaperFileName(event, index);
  const file = new File([blob], name, { type: "image/jpeg" });
  const touch = window.matchMedia("(pointer: coarse)").matches;

  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: `${event.title} — wallpaper` });
      return "shared";
    } catch (e) {
      // Closing the share sheet isn't an error worth reporting
      if (e instanceof DOMException && e.name === "AbortError") return "shared";
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return "downloaded";
}
