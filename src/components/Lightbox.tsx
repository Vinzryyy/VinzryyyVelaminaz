import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link } from "react-router";
import type { Photo, Event } from "@/lib/types";
import { placeholder } from "@/lib/data";
import { KatanaDivider } from "./KatanaDivider";
import { ResponsiveImg } from "./ResponsiveImg";
import { useZoomPan, MIN_ZOOM, MAX_ZOOM } from "@/lib/useZoomPan";
import { trackPhotoView } from "@/lib/analytics";
import { saveWallpaper } from "@/lib/wallpaper";
import { Hanko } from "./Hanko";

const ROUND =
  "flex h-11 w-11 items-center justify-center rounded-full border border-ink/20 bg-sumi/70 text-ink transition-colors duration-200 hover:border-ink/40 hover:bg-card";

/** How far a finger has to pull the photo sideways to reach the next one… */
const SWIPE_PX = 50;
/** …or, for a quick flick over a shorter distance, how fast (px per ms). */
const FLICK_SPEED = 0.35;
/** How long a photo takes to glide into place once the finger lets go. */
const GLIDE_MS = 220;

/**
 * Fullscreen photo viewer with info panel, EXIF data, filmstrip,
 * and keyboard/swipe navigation.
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
  onClose,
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
  const swipeFrom = useRef<{ x: number; time: number } | null>(null);
  /** Set while a swiped photo is still gliding into place: puts it there now. */
  const finishGlide = useRef<(() => void) | null>(null);
  const glideTimer = useRef<number | undefined>(undefined);
  const slideRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const filmstripRef = useRef<HTMLDivElement>(null);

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

  const prev = useCallback(() => {
    dismissHint();
    reset();
    setIdx((i) => (i - 1 + photos.length) % photos.length);
  }, [photos.length, reset, dismissHint]);

  const next = useCallback(() => {
    dismissHint();
    reset();
    setIdx((i) => (i + 1) % photos.length);
  }, [photos.length, reset, dismissHint]);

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
      if (e.key === "Home") setIdx(0);
      if (e.key === "End") setIdx(photos.length - 1);
      if (e.key === "+" || e.key === "=") zoomTo(zoom + 0.5);
      if (e.key === "-" || e.key === "_") zoomTo(zoom - 0.5);
      if (e.key === "0") reset();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, prev, next, isZoomed, reset, zoom, zoomTo, photos.length]);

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

  const exifItems = [
    photo.lens     != null ? { label: "Lens",     value: photo.lens }            : null,
    photo.aperture != null ? { label: "Aperture", value: photo.aperture }        : null,
    photo.shutter  != null ? { label: "Shutter",  value: photo.shutter }         : null,
    photo.iso      != null ? { label: "ISO",      value: String(photo.iso) }     : null,
  ].filter((item): item is { label: string; value: string } => item != null);

  /* ── Swipe: the photo follows the finger, the next one comes along ── */

  const slide = (dx: number, animate = false) => {
    const el = slideRef.current;
    if (!el) return;
    el.style.transition = animate ? `transform ${GLIDE_MS}ms cubic-bezier(0.22, 1, 0.36, 1)` : "none";
    el.style.transform = dx ? `translateX(${dx}px)` : "";
  };

  /** Lets the pulled-in photo glide to the middle, then makes it the open one. */
  const glide = (step: 1 | -1) => {
    const finish = () => {
      clearTimeout(glideTimer.current);
      finishGlide.current = null;
      // Both in one go: the new photo takes the middle as the row jumps back
      flushSync(step === 1 ? next : prev);
      slide(0);
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }
    finishGlide.current = finish;
    slide(-step * (slideRef.current?.offsetWidth ?? 0), true);
    glideTimer.current = window.setTimeout(finish, GLIDE_MS);
  };

  useEffect(() => () => clearTimeout(glideTimer.current), []);

  const swipe = {
    onTouchStart: (e: React.TouchEvent) => {
      finishGlide.current?.();
      const { clientX: x, clientY: y } = e.touches[0];
      touchFrom.current = { x, y };
      // Zoomed in, the same gesture pans the photo
      swipeFrom.current = isZoomed || e.touches.length > 1 || photos.length < 2 ? null : { x, time: Date.now() };
    },
    onTouchMove: (e: React.TouchEvent) => {
      if (swipeFrom.current === null) return;
      if (e.touches.length > 1) {
        swipeFrom.current = null;
        slide(0);
        return;
      }
      slide(e.touches[0].clientX - swipeFrom.current.x);
    },
    onTouchEnd: (e: React.TouchEvent) => {
      lastTouchRef.current = Date.now();
      if (swipeFrom.current === null) return;
      const { x, time } = swipeFrom.current;
      swipeFrom.current = null;
      const dx = e.changedTouches[0].clientX - x;
      const flick = Math.abs(dx) > 15 && Math.abs(dx) / Math.max(1, Date.now() - time) > FLICK_SPEED;
      if (Math.abs(dx) > SWIPE_PX || flick) glide(dx < 0 ? 1 : -1);
      else slide(0, true);
    },
    onTouchCancel: () => {
      swipeFrom.current = null;
      slide(0, true);
    },
  };

  // The photos on either side wait just out of sight. Of two photos, the other
  // one is only on its own side.
  const sides = photos.length > 2 ? [-1, 0, 1] : photos.length === 2 ? (idx === 0 ? [0, 1] : [-1, 0]) : [0];

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={`${photo.title}, photo ${idx + 1} of ${photos.length}`}
      className="lightbox-enter fixed inset-0 z-[100] flex flex-col bg-sumi outline-none"
    >
      {/* ── Progress bar ───────────────────────────────────────── */}
      <div className="absolute inset-x-0 top-0 z-30 h-0.5 bg-ink/10" aria-hidden="true">
        <div
          className="h-full origin-left bg-gradient-to-r from-bloom to-gold transition-transform duration-300 ease-out"
          style={{ transform: `scaleX(${(idx + 1) / photos.length})` }}
        />
      </div>

      {/* ── Main area: image + info panel ───────────────────────── */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto md:flex-row md:overflow-hidden">
        {/* Photo. The dark around it closes the viewer. */}
        <div
          className="relative min-h-[56svh] flex-1 overflow-hidden md:min-h-0"
          onClick={() => { if (!didDrag()) onClose(); }}
          {...swipe}
        >
          {/* Frame counter */}
          <p className="absolute left-4 top-3 z-20 flex h-11 items-center font-mono text-sm tabular-nums text-ink md:left-6" aria-live="polite">
            {idx + 1}
            <span className="text-muted">&nbsp;/&nbsp;{photos.length}</span>
          </p>

          {/* Close */}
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

          {/* Zoom controls: for a mouse. Fingers pinch or double-tap. */}
          <div
            className="absolute bottom-1.5 left-1/2 z-20 hidden -translate-x-1/2 items-center rounded-full border border-ink/20 bg-sumi/80 md:flex"
            onClick={(e) => e.stopPropagation()}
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

          {/* Spinner */}
          {hasSrc && !loaded && !error && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-bloom/30 border-t-bloom" />
            </div>
          )}

          {/* Error message */}
          {error && (
            <div className="absolute inset-0 flex items-center justify-center px-8 text-center" onClick={(e) => e.stopPropagation()}>
              <p className="max-w-xs text-sm leading-6 text-ink">This photo didn’t load. Check your connection, then open it again.</p>
            </div>
          )}

          {/* The photo, with its neighbours beside it */}
          <div ref={slideRef} className="absolute inset-0">
            {sides.map((side) => {
              const at = (idx + side + photos.length) % photos.length;
              const p = photos[at];
              const open = side === 0;
              return (
                <div
                  key={at}
                  aria-hidden={!open || undefined}
                  className="absolute inset-0 flex items-center justify-center py-16 md:p-14"
                  style={{ transform: open ? undefined : `translateX(${side * 100}%)` }}
                >
                  {p.src ? (
                    <img
                      ref={open ? attachImg : undefined}
                      src={p.src}
                      alt={open ? p.title : ""}
                      width={p.width}
                      height={p.height}
                      fetchPriority={open ? "high" : "low"}
                      decoding="async"
                      draggable={false}
                      onLoad={() => setArrived((was) => ({ ...was, [p.src!]: "loaded" }))}
                      onError={() => setArrived((was) => ({ ...was, [p.src!]: "failed" }))}
                      className={`h-auto max-h-full w-auto max-w-full select-none object-contain ${arrived[p.src] === "loaded" ? "opacity-100" : "opacity-0"}`}
                      {...(open && {
                        ...handlers,
                        onClick: (e: React.MouseEvent) => {
                          e.stopPropagation();
                          // A tap also arrives as a click; fingers zoom with a double tap
                          if (Date.now() - lastTouchRef.current < 700) return;
                          if (!didDrag()) toggleZoom({ clientX: e.clientX, clientY: e.clientY });
                        },
                        onDoubleClick: (e: React.MouseEvent) => e.preventDefault(),
                        onTouchEnd: (e: React.TouchEvent) => {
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
                        },
                        style: {
                          transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${zoom})`,
                          transition: dragging
                            ? "opacity 0.2s ease"
                            : "transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease",
                          cursor: isZoomed ? (dragging ? "grabbing" : "grab") : "zoom-in",
                          // Pulling up or down still scrolls to the details on a small phone
                          touchAction: isZoomed ? "none" : "pan-y",
                          willChange: "transform",
                        },
                      })}
                    />
                  ) : (
                    <div className="aspect-[3/2] w-full max-w-2xl" style={{ background: placeholder(at) }} onClick={(e) => e.stopPropagation()} />
                  )}
                </div>
              );
            })}
          </div>

          {/* The name seal, pressed in the corner like on a print. On phones it's beside the title. */}
          {hasSrc && loaded && !error && !isZoomed && (
            <div className="pointer-events-none absolute bottom-3 right-4 z-10 hidden md:block" aria-hidden="true">
              <Hanko className="h-11" rough={false} />
            </div>
          )}

          {/* Gesture hint (first visit only) */}
          {showHint && loaded && (
            <div
              className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
              style={{ animation: "fade-up 0.4s ease-out, page-fade-out 0.3s ease 2.7s forwards" }}
            >
              <p className="rounded-full bg-sumi/90 px-5 py-2.5 text-sm text-ink">
                <span className="hidden md:inline">Click to zoom, arrow keys for the next photo</span>
                <span className="md:hidden">Swipe for the next photo, double-tap to zoom</span>
              </p>
            </div>
          )}

          {/* Prev / Next: in the dark below the photo on phones, beside it on wide screens */}
          {photos.length > 1 && (
            <>
              <button
                type="button"
                className={`absolute bottom-2.5 left-3 z-10 md:bottom-auto md:left-1.5 md:top-1/2 md:-translate-y-1/2 ${ROUND}`}
                onClick={(e) => { e.stopPropagation(); prev(); }}
                aria-label="Previous photo"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button
                type="button"
                className={`absolute bottom-2.5 right-3 z-10 md:bottom-auto md:right-1.5 md:top-1/2 md:-translate-y-1/2 ${ROUND}`}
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

        {/* ── Info panel ──────────────────────────────────────── */}
        <aside className="shrink-0 space-y-4 border-t border-hairline bg-card/60 p-4 md:w-80 md:space-y-6 md:overflow-y-auto md:border-l md:border-t-0 md:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold leading-tight text-ink md:text-2xl">{photo.title}</h2>
              <KatanaDivider active className="my-3 hidden w-16 md:block" />
              {photo.story && <p className="mt-1 text-sm leading-6 text-ink/85">{photo.story}</p>}
              <p className="mt-1 text-sm leading-6 text-muted">
                {photoEvent.location}
                <span className="md:block"><span className="md:hidden">, </span>{photoEvent.date}</span>
              </p>
              {sources && (
                <Link
                  to={`/events/${photoEvent.slug}?photo=${indexInEvent + 1}`}
                  className="mt-1 inline-flex min-h-11 items-center text-sm text-bloom underline decoration-bloom/40 underline-offset-4 transition-colors hover:text-ink"
                >
                  See it in {photoEvent.title}
                </Link>
              )}
            </div>
            <Hanko className="h-11 md:hidden" rough={false} />
          </div>

          {/* Phone wallpaper (壁紙) of this photo */}
          {hasSrc && (
            <button
              type="button"
              onClick={makeWallpaper}
              disabled={wallpaper === "working"}
              className="group flex w-full items-center justify-between gap-3 rounded-md border border-bloom/40 bg-bloom/[0.06] px-4 py-2.5 text-left transition-colors duration-200 hover:border-bloom/80 hover:bg-bloom/10 disabled:opacity-60"
            >
              <span>
                <span className="block text-sm font-semibold text-ink">
                  {wallpaper === "working" ? "Making wallpaper…" : wallpaper === "done" ? "Wallpaper saved" : "Save as phone wallpaper"}
                </span>
                <span className="block text-xs text-muted" role="status">
                  {wallpaper === "error" ? "That didn’t work. Try again?" : "1080 × 2340, with the seal"}
                </span>
              </span>
              <span lang="ja" className="font-brush text-2xl leading-none text-gold" aria-hidden="true">壁紙</span>
            </button>
          )}

          {exifItems.length > 0 && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">
              {exifItems.map(({ label, value }) => (
                <Fragment key={label}>
                  <dt className="text-muted">{label}</dt>
                  <dd className="font-mono text-[13px] text-ink">{value}</dd>
                </Fragment>
              ))}
            </dl>
          )}

          <p className="hidden text-[13px] leading-6 text-muted md:block">
            Arrow keys move between photos, Esc closes. Click or scroll to zoom, then drag to look around.
          </p>
        </aside>
      </div>

      {/* ── Filmstrip ─────────────────────────────────────────── */}
      {photos.length > 1 && (
        <div ref={filmstripRef} className="flex shrink-0 gap-1 overflow-x-auto border-t border-hairline bg-sumi p-1.5 sm:p-2">
          {photos.map((p, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIdx(i)}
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
