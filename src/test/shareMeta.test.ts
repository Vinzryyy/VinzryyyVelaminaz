import { describe, it, expect } from "vitest";
import { injectMeta, SITE } from "../../scripts/share-meta";

const TEMPLATE = `<!doctype html>
<html><head>
    <title>VinzryyySaga</title>
    <meta name="description" content="Event photography by Vinzryyy." />
    <meta property="og:title" content="VinzryyySaga — Event Photography" />
    <meta property="og:description" content="Home description" />
    <meta property="og:url" content="${SITE}/" />
    <meta property="og:image" content="${SITE}/og-cover.jpg" />
    <meta name="twitter:title" content="VinzryyySaga — Event Photography" />
    <meta name="twitter:description" content="Home description" />
    <meta name="twitter:image" content="${SITE}/og-cover.jpg" />
  </head><body><div id="root"></div><script type="module" src="/assets/index.js"></script></body></html>`;

describe("share page head", () => {
  const html = injectMeta(TEMPLATE, {
    path: "/events/jkt48-sctv-awards-2026",
    title: "SCTV Awards 2026 — VinzryyySaga",
    description: "Feni on stage & \"salting\" for $5",
    image: "/og/events/jkt48-sctv-awards-2026.jpg",
  });

  it("puts the page's own title, description, URL and image in", () => {
    expect(html).toContain("<title>SCTV Awards 2026 — VinzryyySaga</title>");
    expect(html).toContain(`<meta property="og:url" content="${SITE}/events/jkt48-sctv-awards-2026" />`);
    expect(html).toContain(`<meta property="og:image" content="${SITE}/og/events/jkt48-sctv-awards-2026.jpg" />`);
    expect(html).toContain(`<meta name="twitter:image" content="${SITE}/og/events/jkt48-sctv-awards-2026.jpg" />`);
    expect(html).not.toContain("Home description");
    expect(html).not.toContain("og-cover.jpg");
  });

  it("escapes quotes and ampersands, and keeps dollar signs", () => {
    expect(html).toContain('content="Feni on stage &amp; &quot;salting&quot; for $5"');
  });

  it("adds the share image size, and no canonical link", () => {
    expect(html).toContain('<meta property="og:image:width" content="1200" />');
    expect(html).toContain('<meta property="og:image:height" content="630" />');
    expect(html).not.toContain('rel="canonical"');
  });

  it("leaves the app itself untouched", () => {
    expect(html).toContain('<div id="root"></div><script type="module" src="/assets/index.js"></script>');
    expect(html.match(/<title>/g)).toHaveLength(1);
    expect(html.match(/og:description/g)).toHaveLength(1);
  });
});
