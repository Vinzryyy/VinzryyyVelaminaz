/**
 * Link previews. Runs after `vite build` (see "build" in package.json) and
 * writes dist/<page>/index.html for every event, member page and the other
 * pages: a copy of dist/index.html with that page's own title, description,
 * URL and share image already in <head>.
 *
 * X, WhatsApp, Discord and LINE build their link previews from the raw HTML
 * without running JavaScript, so before this every shared event link showed
 * the home page's title and photo. Vercel serves these files ahead of the
 * SPA rewrite in vercel.json, and the app boots from them exactly as it does
 * from index.html.
 *
 * Share images (1200 × 630 JPEG, the size X and WhatsApp expect) go to
 * dist/og/. A landscape cover is cropped around its most eye-catching part;
 * a portrait one is shown whole over a blurred copy of itself, so no face
 * gets cut off. Images are cached in node_modules/.cache/share-images.
 *
 * Run: npx tsx scripts/generate-share-pages.ts   (part of `npm run build`)
 */

import sharp from "sharp";
import { createHash } from "node:crypto";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { events } from "../src/content/events.ts";
import { getMembers } from "../src/lib/members.ts";
import { injectMeta, OG_H, OG_W, type PageMeta } from "./share-meta.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PUBLIC = join(ROOT, "public");
const DIST = join(ROOT, "dist");
const CACHE = join(ROOT, "node_modules", ".cache", "share-images");
/** Makes (or reuses from cache) the 1200 × 630 share image for a photo. */
async function shareImage(src: string, out: string): Promise<boolean> {
  const file = join(PUBLIC, ...src.replace(/^\//, "").split("/"));
  if (!existsSync(file)) return false;
  const input = await readFile(file);
  const hash = createHash("sha1").update(input).update("og-v1").digest("hex");
  const cached = join(CACHE, `${hash}.jpg`);
  await mkdir(dirname(out), { recursive: true });
  if (existsSync(cached)) {
    await copyFile(cached, out);
    return true;
  }

  const meta = await sharp(input).metadata();
  const portrait = (meta.height ?? 0) > (meta.width ?? 0);
  let image: Buffer;
  if (!portrait) {
    image = await sharp(input)
      .rotate()
      .resize(OG_W, OG_H, { fit: "cover", position: sharp.strategy.attention })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
  } else {
    const background = await sharp(input)
      .rotate()
      .resize(OG_W, OG_H, { fit: "cover" })
      .blur(40)
      .modulate({ brightness: 0.55 })
      .toBuffer();
    const front = await sharp(input).rotate().resize({ height: OG_H, width: OG_W, fit: "inside" }).toBuffer();
    image = await sharp(background)
      .composite([{ input: front, gravity: "center" }])
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
  }
  await mkdir(CACHE, { recursive: true });
  await writeFile(cached, image);
  await writeFile(out, image);
  return true;
}

function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

async function main() {
  const template = await readFile(join(DIST, "index.html"), "utf8");
  const pages: { meta: PageMeta; photo?: string }[] = [];

  for (const e of events) {
    const cover = e.cover ?? e.photos.find((p) => p.src)?.src;
    pages.push({
      meta: {
        path: `/events/${e.slug}`,
        title: e.seoTitle || `${e.title} — VinzryyySaga`,
        description:
          e.seoDescription || e.subtitle || e.description || `${plural(e.photos.length, "photo")} from ${e.title}.`,
        image: cover ? `/og/events/${e.slug}.jpg` : "/og-cover.jpg",
      },
      photo: cover,
    });
  }

  const members = getMembers(events);
  for (const m of members) {
    const pick = m.photos.find((p) => (p.photo.height ?? 0) > (p.photo.width ?? 0)) ?? m.photos[0];
    pages.push({
      meta: {
        path: `/oshi/${m.slug}`,
        title: `${m.name} — every photo · VinzryyySaga`,
        description: `${plural(m.photos.length, "photo")} of ${m.name} from ${plural(m.eventCount, "event")}${
          m.groups.length ? ` (${m.groups.join(", ")})` : ""
        }.`,
        image: pick?.photo.src ? `/og/oshi/${m.slug}.jpg` : "/og-cover.jpg",
      },
      photo: pick?.photo.src,
    });
  }

  const totalPhotos = events.reduce((n, e) => n + e.photos.length, 0);
  pages.push(
    {
      meta: {
        path: "/oshi",
        title: "Find your oshi — VinzryyySaga",
        description: `${members.length} members, every photo of each one on their own page.`,
        image: members[0] ? `/og/oshi/${members[0].slug}.jpg` : "/og-cover.jpg",
      },
    },
    {
      meta: {
        path: "/frames",
        title: "Every frame — VinzryyySaga",
        description: `All ${totalPhotos} photos from ${plural(events.length, "event")} on one wall: JKT48, KLP48, Quadlips and more.`,
        image: "/og-cover.jpg",
      },
    },
    {
      meta: {
        path: "/omikuji",
        title: "Omikuji — today's fortune · VinzryyySaga",
        description: "Draw today's fortune slip: your luck for wishes, seats and your oshi, with a photo and today's lucky member.",
        image: "/og-cover.jpg",
      },
    },
  );

  let written = 0;
  let images = 0;
  for (const { meta, photo } of pages) {
    const file = join(DIST, ...meta.path.replace(/^\//, "").split("/"), "index.html");
    // Never shadow a real file from public/ at the same URL
    if (existsSync(join(PUBLIC, ...meta.path.replace(/^\//, "").split("/"), "index.html"))) continue;
    if (photo && meta.image.startsWith("/og/")) {
      const ok = await shareImage(photo, join(DIST, ...meta.image.replace(/^\//, "").split("/")));
      if (ok) images += 1;
      else meta.image = "/og-cover.jpg";
    }
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, injectMeta(template, meta));
    written += 1;
  }
  console.log(`share pages: wrote ${written} pages with their own link preview and ${images} share images`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
