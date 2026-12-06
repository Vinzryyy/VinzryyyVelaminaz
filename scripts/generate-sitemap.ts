/**
 * Generates /public/sitemap.xml from the events data.
 * Run: npx tsx scripts/generate-sitemap.ts
 * Also called automatically by the build script.
 */

import { writeFileSync } from "fs";
import { resolve } from "path";

async function main() {
  const { events } = await import("../src/content/events.js") as { events: Array<{
    slug: string;
    photos: Array<{ src?: string }>;
  }> };

  const { getMembers } = await import("../src/lib/members.js");
  // The members module needs full events; the cast above only names what this script reads
  const members = getMembers(events as unknown as Parameters<typeof getMembers>[0]);

  const siteUrl = "https://vinzryyy-velaminaz.vercel.app";
  const today = new Date().toISOString().slice(0, 10);
  const entry = (path: string, changefreq: string, priority: string) =>
    `  <url>\n    <loc>${siteUrl}${path}</loc>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n    <lastmod>${today}</lastmod>\n  </url>`;

  const urls = [
    entry("/", "weekly", "1.0"),
    ...events.map((event) => entry(`/events/${event.slug}`, "monthly", "0.8")),
    entry("/frames", "weekly", "0.7"),
    entry("/oshi", "weekly", "0.7"),
    ...members.map((m) => entry(`/oshi/${m.slug}`, "weekly", "0.6")),
    entry("/omikuji", "daily", "0.5"),
  ];

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>`;

  const outPath = resolve(import.meta.dirname, "../public/sitemap.xml");
  writeFileSync(outPath, sitemap, "utf-8");
  console.log(`Sitemap written to ${outPath} (${urls.length} URLs)`);
}

main().catch(console.error);
