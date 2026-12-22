import { useEffect, useLayoutEffect, useRef } from "react";
import type { Location, NavigationType } from "react-router";

/** Give up on a position after this long. */
const MAX_MS = 3000;
/** The page counts as finished once its height stays the same for this long. */
const STEADY_MS = 350;

const jump = (top: number) => window.scrollTo({ top, behavior: "instant" });
const isPinned = () => document.body.classList.contains("body-locked");

/**
 * Jumps to a position and holds it while the page is still growing (code that
 * loads late, more photos). Stops as soon as the visitor scrolls. Returns a
 * function that stops it early.
 */
export function settleAt(target: () => number | undefined, onDone?: () => void): () => void {
  const begin = performance.now();
  let steadySince = begin;
  let height = 0;
  let frame = 0;

  const stop = () => {
    cancelAnimationFrame(frame);
    for (const type of ["wheel", "touchstart", "keydown"]) window.removeEventListener(type, stop);
    onDone?.();
    onDone = undefined;
  };

  const tick = () => {
    const now = performance.now();
    // An open photo pins the page; it settles once the photo is closed
    const top = isPinned() ? undefined : target();
    if (top !== undefined && Math.abs(window.scrollY - top) > 1) jump(top);
    if (document.documentElement.scrollHeight !== height) {
      height = document.documentElement.scrollHeight;
      steadySince = now;
    }
    const arrived = top !== undefined && Math.abs(window.scrollY - top) <= 1;
    if ((arrived && now - steadySince > STEADY_MS) || now - begin > MAX_MS) stop();
    else frame = requestAnimationFrame(tick);
  };

  for (const type of ["wheel", "touchstart", "keydown"]) window.addEventListener(type, stop, { passive: true });
  tick();
  return stop;
}

/** Jumps to a section by its id, below the fixed bar. */
export function settleAtSection(id: string, onDone?: () => void): () => void {
  return settleAt(() => {
    const el = document.getElementById(id);
    if (!el) return undefined;
    const bar = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const end = document.documentElement.scrollHeight - window.innerHeight;
    return Math.round(Math.max(0, Math.min(end, el.getBoundingClientRect().top + window.scrollY - bar)));
  }, onDone);
}

const STORAGE_KEY = "vinzryyy-scroll";

function savedPositions(): Record<string, number> {
  // Only a reload or a return from another site continues the old visit
  const [entry] = (performance.getEntriesByType?.("navigation") ?? []) as PerformanceNavigationTiming[];
  if (entry?.type !== "reload" && entry?.type !== "back_forward") return {};
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

/**
 * Where a page opens: Back and Forward return to where you were on it, a link
 * to a section (`state.scrollTo` or `#events`) opens there, and every other
 * link opens at the top. The browser can't do this itself here, because the
 * pages load and swap after the address has already changed.
 *
 * `location` and `type` are those of the page on screen, which trails the
 * address while the old page fades out.
 */
export function useScrollMemory(location: Location, type: NavigationType) {
  const positions = useRef<Record<string, number> | null>(null);
  const settling = useRef(false);
  /** The history entry on screen. */
  const entry = useRef<{ key: string; pathname: string } | null>(null);

  // A filter or an open photo is a new entry for the same, unmoved page
  useLayoutEffect(() => {
    positions.current ??= savedPositions();
    const before = entry.current;
    entry.current = { key: location.key, pathname: location.pathname };
    if (before && before.key !== location.key && before.pathname === location.pathname) {
      positions.current[location.key] = positions.current[before.key] ?? window.scrollY;
    }
  }, [location.key, location.pathname]);

  useLayoutEffect(() => {
    const done = () => {
      settling.current = false;
    };
    const saved = type === "POP" ? positions.current?.[location.key] : undefined;
    const section = (location.state as { scrollTo?: string } | null)?.scrollTo ?? location.hash.slice(1);
    if (saved !== undefined) {
      settling.current = true;
      return settleAt(() => saved, done);
    }
    if (section) {
      settling.current = true;
      return settleAtSection(section, done);
    }
    jump(0);
    positions.current![location.key] = 0;
    // Once per page: a filter or a photo changes the address, not the position
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  useEffect(() => {
    history.scrollRestoration = "manual";
    const remember = () => {
      // While a photo is open the page is pinned, which reads as scrolled to 0
      if (settling.current || isPinned() || !positions.current || !entry.current) return;
      positions.current[entry.current.key] = window.scrollY;
    };
    const store = () => {
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(positions.current));
      } catch { /* private mode: Back still works, a reload starts at the top */ }
    };
    window.addEventListener("scroll", remember, { passive: true });
    window.addEventListener("pagehide", store);
    return () => {
      window.removeEventListener("scroll", remember);
      window.removeEventListener("pagehide", store);
    };
  }, []);
}
