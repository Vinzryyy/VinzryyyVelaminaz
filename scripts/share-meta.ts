/**
 * The <head> of a share page: a copy of dist/index.html with one page's own
 * title, description, URL and image, for link previews (see
 * generate-share-pages.ts). Kept apart so tests can check it without sharp.
 */

export const SITE = "https://vinzryyy-velaminaz.vercel.app";
export const OG_W = 1200;
export const OG_H = 630;

export interface PageMeta {
  path: string;
  title: string;
  description: string;
  /** Site-relative path of the share image. */
  image: string;
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Puts a page's own title, description, URL and image into a copy of index.html. */
export function injectMeta(html: string, meta: PageMeta): string {
  const url = `${SITE}${meta.path}`;
  const image = meta.image.startsWith("http") ? meta.image : `${SITE}${meta.image}`;
  const t = escapeHtml(meta.title);
  const d = escapeHtml(meta.description);
  // Replacer functions, not strings: a "$" in a title must stay a "$"
  const set = (source: string, pattern: RegExp, replacement: string) =>
    pattern.test(source)
      ? source.replace(pattern, () => replacement)
      : source.replace("</head>", () => `    ${replacement}\n  </head>`);

  let out = html.replace(/<title>[^<]*<\/title>/, () => `<title>${t}</title>`);
  out = set(out, /<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${d}" />`);
  out = set(out, /<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${t}" />`);
  out = set(out, /<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${d}" />`);
  out = set(out, /<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${escapeHtml(url)}" />`);
  out = set(out, /<meta property="og:image" content="[^"]*"\s*\/?>/, `<meta property="og:image" content="${escapeHtml(image)}" />`);
  out = set(out, /<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${t}" />`);
  out = set(out, /<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${d}" />`);
  out = set(out, /<meta name="twitter:image" content="[^"]*"\s*\/?>/, `<meta name="twitter:image" content="${escapeHtml(image)}" />`);
  // No canonical link here: useDocumentHead adds one at runtime, and a second,
  // static one would point at the wrong page after client-side navigation.
  if (meta.image.startsWith("/og")) {
    // Every share image (dist/og/*.jpg and public/og-cover.jpg) is 1200 × 630
    out = set(out, /<meta property="og:image:width" content="[^"]*"\s*\/?>/, `<meta property="og:image:width" content="${OG_W}" />`);
    out = set(out, /<meta property="og:image:height" content="[^"]*"\s*\/?>/, `<meta property="og:image:height" content="${OG_H}" />`);
  }
  return out;
}
