import { matchPath } from "react-router";
import { LazyLightbox } from "@/components/LazyLightbox";
import { preloadable } from "@/lib/preloadable";

/** Every public page and its address, each in a file of its own. */
export const PAGES = [
  { path: "/", Page: preloadable(() => import("./Home")) },
  { path: "/events/:slug", Page: preloadable(() => import("./EventPage")) },
  { path: "/frames", Page: preloadable(() => import("./FramesPage")) },
  { path: "/oshi", Page: preloadable(() => import("./OshiIndexPage")) },
  { path: "/oshi/:slug", Page: preloadable(() => import("./OshiPage")) },
  { path: "/omikuji", Page: preloadable(() => import("./OmikujiPage")) },
];

/** Fetches the code of the page at an address. Nothing to wait for if there's no such page. */
export async function preloadPage(pathname: string): Promise<void> {
  await PAGES.find(({ path }) => matchPath(path, pathname))?.Page.preload();
}

/**
 * Fetches the code of everything a visitor may open next: the other pages and
 * the photo viewer. Together they weigh less than one photo. One that fails is
 * fetched again when it's opened.
 */
export function preloadEverything() {
  for (const { preload } of [LazyLightbox, ...PAGES.map(({ Page }) => Page)]) preload().catch(() => {});
}
