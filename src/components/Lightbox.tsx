import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router";
import type { Photo, Event } from "@/lib/types";
import { ResponsiveImg } from "./ResponsiveImg";
import { useZoomPan, MIN_ZOOM, MAX_ZOOM } from "@/lib/useZoomPan";
import { trackPhotoView } from "@/lib/analytics";
import { saveWallpaper } from "@/lib/wallpaper";
import { BookCover, Spread } from "./BookPages";
import { playPage, setSound, soundIsOn } from "@/lib/pageSound";
import { bookSize, foldClass, photoBox } from "@/lib/book";
import { placeholder } from "@/lib/data";

const ROUND =
  "flex h-11 w-11 items-center justify-center rounded-full border border-ink/20 bg-sumi/70 text-ink transition-colors duration-200 hover:border-ink/40 hover:bg-card";

/** A flick this fast (px per ms) turns the page, however short it was. */
const FLICK_SPEED = 0.35;
/** One page turn, and the cover opening. */
const TURN_MS = 620;
const OPEN_MS = 900;
/** The book flying out of the pressed photo, and back into it. */
const FLY_MS = 620;
const LEAVE_MS = 340;
/** How far a page lifts when the mouse is at its edge. */
const PEEK = 0.11;
/** A turning page is cut into strips, each bent a little further than the last. */
const STRIPS = 10;
const BEND = 58;

const calm = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** A page on its way over. `from` is null while the cover opens. */
interface Turn {
  from: number | null;
  to: number;
  dir: 1 | -1;
  /** Held by a finger, so it doesn't run by itself. */
  held: boolean;
  /** Picked up by the mouse at its edge: it lifts a little straight away. */
  peek?: boolean;
}

/**
 * Fullscreen photo viewer: a photo book. Pressing a photo opens the book at it.
 * A landscape photo runs across both pages, an upright one faces a page with
 * the name and the story. Pages turn by key, button, filmstrip or finger, and
 * a finger can hold one halfway. Phones show one page at a time.
 *
 * Pages that mix photos from many events (the all-frames wall, member
 * pages) pass `sources`: for each photo, its event and its place in that
 * event. The panel then names the event and links to the photo there.
 */
export function Lightbox({
  event,
  photos,
  startIndex,
  onIndexChange,
  onClose: close,
  sources,
}: {
  event: Event;
  photos: Photo[];
  startIndex: number;
  /** Called when the visitor has moved on to another photo and stays on it. */
  onIndexChange: (index: number) => void;
  onClose: () => void;
  sources?: { event: Event; index: number }[];
}) {
  const [idx, setIdx] = useState(startIndex);
  // Kept per photo, so one that was already waiting beside this one shows at once
  const [arrived, setArrived] = useState<Record<string, "loaded" | "failed">>({});
  const [showHint, setShowHint] = useState(() => !sessionStorage.getItem("lb-hint-seen"));
  const lastTouchRef = useRef(0);
  const lastTapRef = useRef(0);
  const touchFrom = useRef({ x: 0, y: 0 });
  const swipeFrom = useRef<{ x: number; y: number; time: number } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<HTMLDivElement>(null);
  const leafRef = useRef<HTMLDivElement>(null);
  const flyRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  /** The mouse holding a page's edge. */
  const grab = useRef<{ x: number; moved: boolean } | null>(null);
  const [sound, setSoundOn] = useState(soundIsOn);
  const [turn, setTurn] = useState<Turn | null>(() => (calm() ? null : { from: null, to: startIndex, dir: 1, held: false }));
  /** How far the page is over: 0 lies on the right, 1 on the left. */
  const progress = useRef(0);
  const frame = useRef(0);
  const [size, setSize] = useState(() => bookSize(window.innerWidth - 24, window.innerHeight * 0.75));
  const containerRef = useRef<HTMLDivElement>(null);
  const filmstripRef = useRef<HTMLDivElement>(null);

  // The glow behind the photo: the last two, so one fades in over the other
  const [glow, setGlow] = useState([startIndex]);
  if (glow[glow.length - 1] !== idx) setGlow([glow[glow.length - 1], idx]);

  const photo = photos[idx];
  const hasSrc = !!photo.src;
  const loaded = hasSrc && arrived[photo.src!] === "loaded";
  const error = hasSrc && arrived[photo.src!] === "failed";
  const photoEvent = sources?.[idx]?.event ?? event;
  const indexInEvent = sources?.[idx]?.index ?? idx;

  // Track photo views
  useEffect(() => {
    trackPhotoView(photoEvent.slug, indexInEvent);
  }, [photoEvent.slug, indexInEvent]);

  /* ── Wallpaper ──────────────────────────────────────────────── */

  // Remembered per photo, so moving to the next photo shows the button fresh
  const [wallpaperJob, setWallpaperJob] = useState<{ idx: number; state: "working" | "done" | "error" } | null>(null);
  const wallpaper = wallpaperJob?.idx === idx ? wallpaperJob.state : "idle";
  const makeWallpaper = useCallback(async () => {
    const forIdx = idx;
    setWallpaperJob({ idx: forIdx, state: "working" });
    try {
      await saveWallpaper(photo, photoEvent, indexInEvent);
      setWallpaperJob({ idx: forIdx, state: "done" });
    } catch {
      setWallpaperJob({ idx: forIdx, state: "error" });
    }
  }, [idx, photo, photoEvent, indexInEvent]);

  const { zoom, offset, dragging, attachImg, isZoomed, didDrag, zoomTo, toggleZoom, reset, handlers } =
    useZoomPan(idx);

  const dismissHint = useCallback(() => {
    if (showHint) {
      setShowHint(false);
      sessionStorage.setItem("lb-hint-seen", "1");
    }
  }, [showHint]);

  // Auto-dismiss hint after 3 seconds
  useEffect(() => {
    if (!showHint) return;
    const t = setTimeout(dismissHint, 3000);
    return () => clearTimeout(t);
  }, [showHint, dismissHint]);

  /* ── Navigation ─────────────────────────────────────────────── */

  /** Turns to a photo. Called again mid-turn, the running turn just ends. */
  const goTo = useCallback((to: number, dir: 1 | -1) => {
    dismissHint();
    reset();
    if (to === idx) return;
    cancelAnimationFrame(frame.current);
    progress.current = dir === 1 ? 0 : 1;
    setTurn(calm() ? null : { from: idx, to, dir, held: false });
    setIdx(to);
    if (sound) playPage();
  }, [idx, reset, dismissHint, sound]);

  const prev = useCallback(() => goTo((idx - 1 + photos.length) % photos.length, -1), [goTo, idx, photos.length]);
  const next = useCallback(() => goTo((idx + 1) % photos.length, 1), [goTo, idx, photos.length]);

  /* ── The turning page ───────────────────────────────────────── */

  /** Bends and shades the page for how far over it is. */
  const pose = useCallback((p: number) => {
    progress.current = p;
    const lift = Math.sin(Math.PI * p);
    const leaf = leafRef.current;
    // The edge by the spine leads, the free edge trails behind
    const bend = (BEND / (STRIPS - 1)) * lift;
    const first = -180 * p - (BEND / 2) * lift;
    // Light falls from above: a page standing up is dark, one just past flat catches a gleam
    const light = (i: number) => {
      const angle = (Math.min(180, Math.max(0, -(first + i * bend))) * Math.PI) / 180;
      return { shade: Math.sin(angle) * 0.44, gleam: Math.max(0, Math.sin(angle * 2)) ** 3 * 0.2 * lift };
    };
    leaf?.querySelectorAll<HTMLElement>("[data-strip]").forEach((strip, i) => {
      strip.style.transform = `rotateY(${i === 0 ? first : bend}deg)`;
      const near = light(i - 0.5);
      const far = light(i + 0.5);
      strip.style.setProperty("--near", near.shade.toFixed(3));
      strip.style.setProperty("--far", far.shade.toFixed(3));
      strip.style.setProperty("--gleam-near", near.gleam.toFixed(3));
      strip.style.setProperty("--gleam-far", far.gleam.toFixed(3));
    });
    const book = bookRef.current;
    book?.style.setProperty("--cast", (lift * 0.5).toFixed(3));
    // A closed book is only its right half: it slides to the middle as it opens
    if (book) book.style.transform = book.dataset.opening === "spread" ? `translateX(${-25 * (1 - p)}%)` : "";
  }, []);

  /** Lets the page go: to one side, where the turn is done, or to a place it waits at. */
  const run = useCallback((end: number, ms: number) => {
    const start = progress.current;
    const began = performance.now();
    cancelAnimationFrame(frame.current);
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - began) / ms));
      pose(start + (end - start) * (start === 0 || start === 1 ? ease(t) : 1 - (1 - t) ** 3));
      if (t < 1) frame.current = requestAnimationFrame(step);
      else if (end === 0 || end === 1) setTurn(null);
    };
    frame.current = requestAnimationFrame(step);
  }, [pose]);

  useLayoutEffect(() => {
    pose(turn ? progress.current : 1);
    if (turn?.peek) {
      run(turn.dir === 1 ? PEEK : 1 - PEEK, 240);
      return () => cancelAnimationFrame(frame.current);
    }
    if (!turn || turn.held) return;
    run(turn.dir === 1 ? 1 : 0, turn.from === null ? OPEN_MS : TURN_MS);
    return () => cancelAnimationFrame(frame.current);
  }, [turn, pose, run]);

  /* ── Out of the pressed photo, and back into it ─────────────── */

  /** The transform that puts the book on top of a photo in the page behind. */
  const ontoPhoto = useCallback((i: number): string | null => {
    const from = document.querySelector<HTMLElement>(`[data-photo="${i}"]`)?.getBoundingClientRect();
    const fly = flyRef.current?.getBoundingClientRect();
    if (!from?.width || !fly?.width || from.bottom < 0 || from.top > window.innerHeight) return null;
    const scale = Math.min(from.width / fly.width, from.height / fly.height);
    const dx = from.left + from.width / 2 - (fly.left + fly.width / 2);
    const dy = from.top + from.height / 2 - (fly.top + fly.height / 2);
    return `translate(${dx}px, ${dy}px) scale(${scale})`;
  }, []);

  useLayoutEffect(() => {
    const el = flyRef.current;
    if (!el?.animate || calm()) return;
    const fly = el.animate([{ transform: ontoPhoto(startIndex) ?? "scale(0.86)" }, { transform: "none" }], {
      duration: FLY_MS,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    });
    return () => fly.cancel();
    // Only when the viewer opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const leaving = useRef(false);
  const onClose = useCallback(() => {
    if (leaving.current) return;
    const el = flyRef.current;
    if (!el?.animate || calm()) {
      close();
      return;
    }
    leaving.current = true;
    const timing = { duration: LEAVE_MS, easing: "cubic-bezier(0.5, 0, 0.75, 0.4)", fill: "forwards" as const };
    el.animate([{ transform: "none" }, { transform: ontoPhoto(idx) ?? "scale(0.86)" }], timing);
    containerRef.current?.animate([{ opacity: 1 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }], timing).addEventListener("finish", close);
  }, [close, idx, ontoPhoto]);

  // The book is as large as the space between the top of the screen and the caption
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const style = getComputedStyle(stage);
      const w = stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const h = stage.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      if (w <= 0 || h <= 0) return;
      const fits = bookSize(w, h);
      setSize((was) => (was.pageW === fits.pageW && was.pageH === fits.pageH && was.single === fits.single ? was : fits));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(stage);
    return () => watch.disconnect();
  }, []);

  // Have the facing photos ready before their page is turned
  useEffect(() => {
    if (!loaded) return;
    for (const step of [1, -1]) {
      const src = photos[(idx + step + photos.length) % photos.length].src;
      if (src) new Image().src = src;
    }
  }, [idx, loaded, photos]);

  /* ── Tell the page which photo is open ──────────────────────── */

  // After a short rest: Safari refuses more than 100 address changes in 30
  // seconds, which holding down an arrow key would reach
  useEffect(() => {
    if (idx === startIndex) return;
    const t = setTimeout(() => onIndexChange(idx), 250);
    return () => clearTimeout(t);
  }, [idx, startIndex, onIndexChange]);

  /* ── Hold the page still, and land on the last photo ────────── */

  const lastIdx = useRef(idx);
  useEffect(() => {
    lastIdx.current = idx;
  }, [idx]);

  // A layout effect, so that leaving for another page undoes this before that
  // page picks its own scroll position
  useLayoutEffect(() => {
    // iOS Safari needs position:fixed to truly prevent background scroll
    const scrollY = window.scrollY;
    document.body.classList.add("body-locked");
    document.body.style.top = `-${scrollY}px`;
    containerRef.current?.focus();
    return () => {
      document.body.classList.remove("body-locked");
      document.body.style.top = "";
      window.scrollTo({ top: scrollY, behavior: "instant" });
      const frame = document.querySelector<HTMLElement>(`[data-photo="${lastIdx.current}"]`);
      if (!frame) return;
      const { top, bottom } = frame.getBoundingClientRect();
      if (bottom < 100 || top > window.innerHeight - 60) frame.scrollIntoView({ block: "center", behavior: "instant" });
      frame.focus({ preventScroll: true });
    };
  }, []);

  /* ── Keyboard ───────────────────────────────────────────────── */

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Esc backs out of zoom before it closes the whole lightbox
      if (e.key === "Escape") { if (isZoomed) reset(); else onClose(); }
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
      if (e.key === "Home") goTo(0, -1);
      if (e.key === "End") goTo(photos.length - 1, 1);
      if (e.key === "+" || e.key === "=") zoomTo(zoom + 0.5);
      if (e.key === "-" || e.key === "_") zoomTo(zoom - 0.5);
      if (e.key === "0") reset();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, prev, next, isZoomed, reset, zoom, zoomTo, goTo, photos.length]);

  /* ── Focus trap ──────────────────────────────────────────────── */

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onTab = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;

      const focusable = container.querySelectorAll<HTMLElement>(
        'button, [href], [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    container.addEventListener("keydown", onTab);
    return () => container.removeEventListener("keydown", onTab);
  }, [idx]);

  /* ── Auto-scroll filmstrip to active thumbnail ──────────────── */

  useEffect(() => {
    const active = filmstripRef.current?.querySelector('[aria-current="true"]');
    active?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [idx]);

  /* ── EXIF ───────────────────────────────────────────────────── */

  const exif = [photo.lens, photo.aperture, photo.shutter, photo.iso != null && `ISO ${photo.iso}`].filter(Boolean).join(", ");

  /* ── Swipe: the finger holds the page ───────────────────────── */

  const swipe = {
    onTouchStart: (e: React.TouchEvent) => {
      const { clientX: x, clientY: y } = e.touches[0];
      touchFrom.current = { x, y };
      // Zoomed in, the same gesture pans the photo
      swipeFrom.current = isZoomed || e.touches.length > 1 || photos.length < 2 || calm() ? null : { x, y, time: Date.now() };
    },
    onTouchMove: (e: React.TouchEvent) => {
      const from = swipeFrom.current;
      if (!from) return;
      const dx = e.touches[0].clientX - from.x;
      if (e.touches.length > 1) {
        swipeFrom.current = null;
        if (turn?.held) run(turn.dir === 1 ? 0 : 1, 200);
        return;
      }
      if (!turn?.held) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.touches[0].clientY - from.y)) return;
        cancelAnimationFrame(frame.current);
        const dir = dx < 0 ? 1 : -1;
        progress.current = dir === 1 ? 0 : 1;
        setTurn({ from: idx, to: (idx + dir + photos.length) % photos.length, dir, held: true });
        return;
      }
      const over = Math.min(0.97, Math.max(0, (-dx * turn.dir) / (size.pageW * (size.single ? 1 : 1.6))));
      pose(turn.dir === 1 ? over : 1 - over);
    },
    onTouchEnd: (e: React.TouchEvent) => {
      lastTouchRef.current = Date.now();
      const from = swipeFrom.current;
      swipeFrom.current = null;
      if (!from || !turn?.held) return;
      const dx = e.changedTouches[0].clientX - from.x;
      const over = turn.dir === 1 ? progress.current : 1 - progress.current;
      const flick = -dx * turn.dir > 15 && Math.abs(dx) / Math.max(1, Date.now() - from.time) > FLICK_SPEED;
      if (over > 0.35 || flick) {
        dismissHint();
        setIdx(turn.to);
        if (sound) playPage();
        run(turn.dir === 1 ? 1 : 0, 380);
      } else {
        run(turn.dir === 1 ? 0 : 1, 260);
      }
    },
    onTouchCancel: () => {
      swipeFrom.current = null;
      if (turn?.held) run(turn.dir === 1 ? 0 : 1, 260);
    },
  };

  const { pageW, pageH, single } = size;

  /* ── Mouse: a page lifts at its edge, and can be pulled over ── */

  /** Which edge the mouse is at, and how its page counts from there. */
  const gripOf = (e: React.PointerEvent<HTMLElement>) => {
    const dir: 1 | -1 = e.currentTarget.dataset.dir === "1" ? 1 : -1;
    return {
      dir,
      back: dir === 1 ? 0 : 1,
      mine: turn?.held && turn.dir === dir,
      over: (p: number) => (dir === 1 ? p : 1 - p),
    };
  };

  const grip = {
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      const { dir, back, mine, over } = gripOf(e);
      if (e.pointerType !== "mouse" || calm()) return;
      if (!turn) {
        progress.current = back;
        setTurn({ from: idx, to: (idx + dir + photos.length) % photos.length, dir, held: true, peek: true });
        return;
      }
      if (!mine) return;
      if (!grab.current) {
        return;
      }
      const dx = e.clientX - grab.current.x;
      if (Math.abs(dx) > 4) grab.current.moved = true;
      if (!grab.current.moved) return;
      cancelAnimationFrame(frame.current);
      pose(over(Math.min(0.97, Math.max(0.01, PEEK + (-dx * dir) / (pageW * 1.9)))));
    },
    onPointerLeave: (e: React.PointerEvent<HTMLElement>) => {
      const { back, mine } = gripOf(e);
      if (mine && !grab.current) run(back, 200);
    },
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      e.preventDefault();
      grab.current = { x: e.clientX, moved: false };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => {
      const { dir, back, mine, over } = gripOf(e);
      const held = grab.current;
      grab.current = null;
      if (!held) return;
      if (!turn || !mine) {
        if (!held.moved) (dir === 1 ? next : prev)();
        return;
      }
      // A plain click turns the page; a pulled one goes over from a third of the way
      if (held.moved && over(progress.current) < 0.33) {
        run(back, 260);
        return;
      }
      dismissHint();
      setIdx(turn.to);
      if (sound) playPage();
      run(1 - back, held.moved ? 380 : TURN_MS);
    },
    onPointerCancel: (e: React.PointerEvent<HTMLElement>) => {
      const { back, mine } = gripOf(e);
      grab.current = null;
      if (mine) run(back, 260);
    },
  };

  /** The whole book leans a little towards the mouse. */
  const lean = (e: React.PointerEvent) => {
    const el = tiltRef.current;
    if (!el || e.pointerType !== "mouse" || calm()) return;
    const x = isZoomed ? 0 : e.clientX / window.innerWidth - 0.5;
    const y = isZoomed ? 0 : e.clientY / window.innerHeight - 0.5;
    el.style.transform = `perspective(1800px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 7).toFixed(2)}deg)`;
  };

  /* ── What lies where while a page turns ─────────────────────── */

  const bookW = single ? pageW : pageW * 2;
  const eventOf = (i: number) => sources?.[i]?.event ?? event;
  const spread = (i: number) => <Spread photo={photos[i]} event={eventOf(i)} index={i} size={size} />;
  // The open book already shows the photo being turned to
  const shown = turn ? turn.to : idx;
  const shownPhoto = photos[shown];
  const box = photoBox(shownPhoto, size);
  // The turning page: its front is a right-hand page, its back a left-hand one
  const front = turn && (turn.dir === 1 ? turn.from : turn.to);
  const back = turn && (turn.dir === 1 ? turn.to : turn.from);
  const stripW = pageW / STRIPS;
  const leafStrip = (i: number): React.ReactNode =>
    i < STRIPS && (
      <div
        data-strip
        className="pbook-strip"
        style={{ left: i === 0 ? 0 : stripW, width: stripW + 1, height: pageH }}
      >
        <div className="pbook-face">
          <div className="absolute top-0" style={{ left: -i * stripW - (single || front === null ? 0 : pageW) }}>
            {front === null ? <BookCover event={event} size={size} /> : spread(front)}
          </div>
        </div>
        <div className="pbook-face pbook-face-back pbook-paper">
          {!single && back !== null && (
            <div className="absolute top-0" style={{ left: -(pageW - (i + 1) * stripW) }}>{spread(back)}</div>
          )}
        </div>
        {leafStrip(i + 1)}
      </div>
    );
  const read = photos.length > 1 ? idx / (photos.length - 1) : 0;

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={`${photo.title}, photo ${idx + 1} of ${photos.length}`}
      className="lightbox-enter fixed inset-0 z-[100] flex flex-col overflow-hidden bg-sumi outline-none"
    >
      {/* ── Glow: a tiny, blurred copy of the photo fills the dark ─ */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-50" aria-hidden="true">
        {glow.map((i) => photos[i].src && (
          <ResponsiveImg
            key={i}
            src={photos[i].src!}
            alt=""
            sizes="120px"
            className="lightbox-glow absolute left-[40%] top-[40%] h-1/5 w-1/5 object-cover"
          />
        ))}
      </div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-sumi/50 via-transparent to-sumi" aria-hidden="true" />

      {/* ── Progress bar ───────────────────────────────────────── */}
      <div className="absolute inset-x-0 top-0 z-30 h-0.5 bg-ink/10" aria-hidden="true">
        <div
          className="h-full origin-left bg-gradient-to-r from-bloom to-gold transition-transform duration-300 ease-out"
          style={{ transform: `scaleX(${(idx + 1) / photos.length})` }}
        />
      </div>

      {/* ── The book. The dark around it closes the viewer. ──────── */}
      <div
        ref={stageRef}
        className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-3 pb-2 pt-16 md:px-20 md:pb-4 md:pt-8 md:portrait:pt-16 [@media(max-height:500px)]:py-3"
        style={{ touchAction: "none" }}
        onClick={() => { if (!didDrag()) onClose(); }}
        onPointerMove={lean}
        {...swipe}
      >
        <p className="absolute left-4 top-3 z-20 flex h-11 items-center font-mono text-sm tabular-nums text-ink md:left-6" aria-live="polite">
          {idx + 1}
          <span className="text-ink/60">&nbsp;/&nbsp;{photos.length}</span>
        </p>

        <button
          type="button"
          className={`absolute right-16 top-3 z-20 ${ROUND}`}
          onClick={(e) => {
            e.stopPropagation();
            setSound(!sound);
            setSoundOn(!sound);
            if (!sound) playPage();
          }}
          aria-label="Page sound"
          aria-pressed={sound}
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" />
            {sound ? <path d="M15.5 9a4.2 4.2 0 010 6M18 6.5a7.8 7.8 0 010 11" /> : <path d="M16 9.5l5 5M21 9.5l-5 5" />}
          </svg>
        </button>

        <button
          type="button"
          className={`absolute right-3 top-3 z-20 ${ROUND}`}
          onClick={(e) => { e.stopPropagation(); onClose(); }}
          aria-label="Close photo"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div ref={flyRef} className="shrink-0">
        <div ref={tiltRef} className="pbook-tilt">
        <div
          ref={bookRef}
          data-opening={turn?.from === null ? (single ? "page" : "spread") : undefined}
          className="relative shrink-0"
          style={{ width: bookW, height: pageH }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* The pages already read, and those still to come */}
          {!single && turn?.from !== null && <div className="pbook-edge right-full" style={{ width: 3 + read * 11 }} />}
          <div className="pbook-edge left-full" style={{ width: single ? 4 : 3 + (1 - read) * 11 }} />

          {/* The open pages, with the photo you can zoom */}
          <div className="pbook-open absolute inset-0" style={turn?.from === null && !single ? { clipPath: "inset(0 0 0 50%)" } : undefined}>
            {spread(shown)}
            {shownPhoto.src && !error && (
              <div className="absolute inset-0" style={isZoomed ? { zIndex: 5 } : undefined}>
                <img
                  key={shownPhoto.src}
                  ref={attachImg}
                  src={shownPhoto.src}
                  alt={shownPhoto.title}
                  width={shownPhoto.width}
                  height={shownPhoto.height}
                  fetchPriority="high"
                  decoding="async"
                  draggable={false}
                  onLoad={() => setArrived((was) => ({ ...was, [shownPhoto.src!]: "loaded" }))}
                  onError={() => setArrived((was) => ({ ...was, [shownPhoto.src!]: "failed" }))}
                  className={`absolute max-w-none select-none object-cover ${loaded ? "opacity-100" : "opacity-0"}`}
                  {...handlers}
                  onClick={(e) => {
                    // A tap also arrives as a click; fingers zoom with a double tap
                    if (Date.now() - lastTouchRef.current < 700) return;
                    if (!didDrag()) toggleZoom({ clientX: e.clientX, clientY: e.clientY });
                  }}
                  onDoubleClick={(e) => e.preventDefault()}
                  onTouchEnd={(e) => {
                    handlers.onTouchEnd(e);
                    const now = Date.now();
                    const touch = e.changedTouches[0];
                    if (Math.hypot(touch.clientX - touchFrom.current.x, touch.clientY - touchFrom.current.y) > 10) {
                      lastTapRef.current = 0; // a swipe or a pan, not a tap
                    } else if (now - lastTapRef.current < 300) {
                      e.preventDefault();
                      dismissHint();
                      toggleZoom({ clientX: touch.clientX, clientY: touch.clientY });
                      lastTapRef.current = 0;
                    } else {
                      lastTapRef.current = now;
                    }
                  }}
                  style={{
                    ...box,
                    transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${zoom})`,
                    transition: dragging ? "none" : "transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)",
                    cursor: isZoomed ? (dragging ? "grabbing" : "grab") : "zoom-in",
                    touchAction: "none",
                  }}
                />
              </div>
            )}
            {!isZoomed && <div className={`pointer-events-none absolute inset-0 ${foldClass(shownPhoto, size)}`} />}
          </div>

          {/* While a page turns: the half it has yet to uncover or cover, then the page itself */}
          {turn && (
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              {turn.from !== null && !(single && turn.dir === 1) && (
                <div
                  className="absolute top-0 overflow-hidden"
                  style={{ left: turn.dir === 1 || single ? 0 : pageW, width: pageW, height: pageH }}
                >
                  <div className="absolute top-0" style={{ left: turn.dir === 1 || single ? 0 : -pageW }}>{spread(turn.from)}</div>
                </div>
              )}
              <div className="pbook-cast" style={turn.from === null && !single ? { left: pageW } : undefined} />
              <div ref={leafRef} className="pbook-leaf" style={{ left: single ? 0 : pageW, width: pageW, height: pageH }}>
                {leafStrip(0)}
              </div>
            </div>
          )}

          {/* The outer edges, for a mouse to pick a page up by */}
          {photos.length > 1 && !isZoomed && turn?.from !== null && (
            <>
              {!single && <div className="pbook-grip left-0" data-dir="-1" {...grip} aria-hidden="true" />}
              <div className="pbook-grip right-0" data-dir="1" {...grip} aria-hidden="true" />
            </>
          )}

          {error && (
            <p className="absolute left-1/2 top-1/2 w-72 -translate-x-1/2 -translate-y-1/2 rounded bg-sumi/90 p-4 text-center text-sm leading-6 text-ink">
              This photo didn’t load. Check your connection, then open it again.
            </p>
          )}
        </div>
        </div>
        </div>

        {/* Gesture hint (first visit only) */}
        {showHint && loaded && !turn && (
          <div
            className="pointer-events-none absolute inset-x-0 bottom-6 z-20 flex justify-center"
            style={{ animation: "fade-up 0.4s ease-out, page-fade-out 0.3s ease 2.7s forwards" }}
          >
            <p className="rounded-full bg-sumi/90 px-5 py-2.5 text-sm text-ink">
              <span className="hidden md:inline">Pull a page by its edge, or use the arrow keys. Click to zoom.</span>
              <span className="md:hidden">Swipe to turn the page, double-tap to zoom</span>
            </p>
          </div>
        )}

        {/* Prev / Next: beside the book on wide screens. On phones, swipe or use the filmstrip. */}
        {photos.length > 1 && (
          <>
            <button
              type="button"
              className={`absolute left-4 top-1/2 z-10 -translate-y-1/2 max-md:hidden ${ROUND}`}
              onClick={(e) => { e.stopPropagation(); prev(); }}
              aria-label="Previous photo"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              type="button"
              className={`absolute right-4 top-1/2 z-10 -translate-y-1/2 max-md:hidden ${ROUND}`}
              onClick={(e) => { e.stopPropagation(); next(); }}
              aria-label="Next photo"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </>
        )}
      </div>

      {/* ── Caption: who, what, where ───────────────────────────── */}
      <div className="relative flex shrink-0 items-center gap-3 px-4 pb-3 pt-1 md:gap-5 md:px-6 md:pb-4 [@media(max-height:500px)]:hidden">
        <div className="min-w-0 flex-1">
          <h2 className="max-md:sr-only font-display text-xl font-bold leading-tight text-ink md:text-2xl">{photo.title}</h2>
          {photo.story && <p className="max-md:sr-only mt-0.5 text-sm leading-5 text-ink/90 md:text-[15px] md:leading-6">{photo.story}</p>}
          <p className="max-md:sr-only mt-0.5 text-[13px] leading-5 text-ink/65">
            {photoEvent.location}, {photoEvent.date}
            {exif && <span className="max-md:hidden">. {exif}</span>}
          </p>
          {sources && (
            <Link
              to={`/events/${photoEvent.slug}?photo=${indexInEvent + 1}`}
              className="inline-flex min-h-11 items-center text-sm text-bloom underline decoration-bloom/40 underline-offset-4 transition-colors hover:text-ink md:min-h-8"
            >
              See it in {photoEvent.title}
            </Link>
          )}
        </div>

        {/* Zoom controls: for a mouse. Fingers pinch or double-tap. */}
        <div
          className="hidden items-center rounded-full border border-ink/20 bg-sumi/50 md:flex"
        >
          <button
            type="button"
            onClick={() => zoomTo(zoom - 0.5)}
            disabled={zoom <= MIN_ZOOM}
            className="flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors duration-200 hover:bg-ink/10 disabled:pointer-events-none disabled:opacity-35"
            aria-label="Zoom out"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
              <path strokeLinecap="round" d="M5 12h14" />
            </svg>
          </button>
          <button
            type="button"
            onClick={reset}
            className="h-10 min-w-[3.5rem] rounded-full px-2 font-mono text-xs tabular-nums text-ink transition-colors duration-200 hover:bg-ink/10"
            aria-label="Reset zoom"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => zoomTo(zoom + 0.5)}
            disabled={zoom >= MAX_ZOOM}
            className="flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors duration-200 hover:bg-ink/10 disabled:pointer-events-none disabled:opacity-35"
            aria-label="Zoom in"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
              <path strokeLinecap="round" d="M12 5v14M5 12h14" />
            </svg>
          </button>
        </div>

        {/* Phone wallpaper (壁紙) of this photo */}
        {hasSrc && (
          <button
            type="button"
            onClick={makeWallpaper}
            disabled={wallpaper === "working"}
            aria-label="Save as phone wallpaper"
            className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-full border border-gold/50 bg-sumi/50 px-4 text-sm font-medium text-ink transition-colors duration-200 hover:border-gold hover:bg-gold/15 disabled:opacity-60"
          >
            <span lang="ja" className="font-brush text-xl leading-none text-gold max-md:hidden" aria-hidden="true">壁紙</span>
            <span role="status">
              {wallpaper === "working" ? "Saving…" : wallpaper === "done" ? "Saved" : wallpaper === "error" ? "Try again" : <><span className="max-md:hidden">Save as wallpaper</span><span className="md:hidden">Wallpaper</span></>}
            </span>
          </button>
        )}
      </div>

      {/* ── Filmstrip ─────────────────────────────────────────── */}
      {photos.length > 1 && (
        <div ref={filmstripRef} className="relative flex shrink-0 gap-1 overflow-x-auto [@media(max-height:500px)]:hidden p-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] sm:p-2">
          {photos.map((p, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i, i > idx ? 1 : -1)}
              className={`h-12 w-12 shrink-0 overflow-hidden rounded-[2px] transition-opacity duration-200 sm:h-14 sm:w-14 ${
                i === idx ? "opacity-100 outline-2 -outline-offset-2 outline-bloom" : "opacity-55 hover:opacity-100"
              }`}
              aria-label={`Go to photo ${i + 1}, ${p.title}`}
              aria-current={i === idx ? "true" : undefined}
            >
              {p.src ? (
                <ResponsiveImg src={p.src} alt="" className="h-full w-full object-cover" loading="lazy" sizes="84px" />
              ) : (
                <span className="block h-full w-full" style={{ background: placeholder(i) }} />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
