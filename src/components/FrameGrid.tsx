import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import type { FrameRef } from "@/lib/frames";
import { masonry } from "@/lib/masonry";
import { ResponsiveImg } from "./ResponsiveImg";

const Lightbox = lazy(() => import("./Lightbox").then((m) => ({ default: m.Lightbox })));

const PAGE = 48;

function columnCount(width: number): number {
  if (width >= 1280) return 4;
  if (width >= 640) return 3;
  return 2;
}

function useColumns(): number {
  const [cols, setCols] = useState(() => columnCount(typeof window === "undefined" ? 1280 : window.innerWidth));
  useEffect(() => {
    const onResize = () => setCols(columnCount(window.innerWidth));
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return cols;
}

/**
 * A wall of photos from any number of events: loads 48 at a time as you
 * scroll, and opens them in the lightbox with each photo's own event.
 */
export function FrameGrid({ frames, showEvent = true }: { frames: FrameRef[]; showEvent?: boolean }) {
  const cols = useColumns();
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<number | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);

  // A new filter starts from the top again
  const [prevFrames, setPrevFrames] = useState(frames);
  if (prevFrames !== frames) {
    setPrevFrames(frames);
    setShown(PAGE);
  }

  useEffect(() => {
    const el = sentinel.current;
    if (!el || shown >= frames.length) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setShown((n) => Math.min(frames.length, n + PAGE));
      },
      { rootMargin: "800px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shown, frames.length]);

  const columns = useMemo(() => masonry(frames.slice(0, shown), cols), [frames, shown, cols]);
  const photos = useMemo(() => frames.map((f) => f.photo), [frames]);
  const sources = useMemo(() => frames.map((f) => ({ event: f.event, index: f.index })), [frames]);

  return (
    <>
      <div className="flex items-start gap-2 sm:gap-3">
        {columns.map((column, c) => (
          <div key={c} className="flex min-w-0 flex-1 flex-col gap-2 sm:gap-3">
            {column.map(({ frame, at }) => {
              const { photo, event } = frame;
              const ratio = photo.width && photo.height ? `${photo.width} / ${photo.height}` : "4 / 5";
              return (
                <button
                  key={`${event.slug}-${frame.index}`}
                  type="button"
                  onClick={() => setOpen(at)}
                  className="group relative block w-full overflow-hidden rounded-md border border-hairline/60 bg-card text-left"
                  style={{ aspectRatio: ratio }}
                  aria-label={`View ${photo.title}${showEvent ? `, from ${event.title}` : ""}`}
                >
                  <ResponsiveImg
                    src={photo.src}
                    alt={photo.title}
                    width={photo.width}
                    height={photo.height}
                    loading="lazy"
                    decoding="async"
                    sizes={`(min-width: 1280px) 25vw, (min-width: 640px) 33vw, 50vw`}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                  <span className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-black/10 to-transparent p-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                    <span className="font-display text-sm font-semibold text-white">{photo.title}</span>
                    {showEvent && <span className="mt-0.5 font-mono text-[10px] text-white/70">{event.title}</span>}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {shown < frames.length && (
        <div ref={sentinel} className="flex justify-center py-10">
          <button
            type="button"
            onClick={() => setShown((n) => Math.min(frames.length, n + PAGE))}
            className="rounded-full border border-hairline px-5 py-2 font-mono text-xs text-muted transition-colors hover:border-bloom/40 hover:text-ink"
          >
            Show more ({frames.length - shown} left)
          </button>
        </div>
      )}

      {open !== null && frames[open] && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-sumi/98">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-bloom/30 border-t-bloom" />
            </div>
          }
        >
          <Lightbox
            event={frames[open].event}
            photos={photos}
            sources={sources}
            startIndex={open}
            onClose={() => setOpen(null)}
          />
        </Suspense>
      )}
    </>
  );
}
