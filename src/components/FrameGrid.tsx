import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FrameRef } from "@/lib/frames";
import { masonry } from "@/lib/masonry";
import { useByWidth } from "@/lib/useByWidth";
import { usePhotoViewer } from "@/lib/usePhotoViewer";
import { LazyLightbox } from "./LazyLightbox";
import { PhotoFrame } from "./PhotoFrame";
import { ViewerLoading } from "./ViewerLoading";

const PAGE = 48;
const columnCount = (width: number) => (width >= 1280 ? 4 : width >= 640 ? 3 : 2);

/**
 * A wall of photos from any number of events: loads 48 at a time as you
 * scroll, and opens them in the lightbox with each photo's own event.
 */
export function FrameGrid({ frames, showEvent = true }: { frames: FrameRef[]; showEvent?: boolean }) {
  const cols = useByWidth(columnCount);
  const [shown, setShown] = useState(PAGE);
  const viewer = usePhotoViewer(frames.length, false);
  const open = viewer.index;
  const sentinel = useRef<HTMLDivElement>(null);

  // A new filter starts from the top again
  const [prevFrames, setPrevFrames] = useState(frames);
  if (prevFrames !== frames) {
    setPrevFrames(frames);
    setShown(PAGE);
  }
  // The wall reaches at least as far as the open photo, so closing it lands there
  if (open !== null && open >= shown) setShown(open + PAGE);

  const showMore = useCallback(() => setShown((n) => Math.min(frames.length, n + PAGE)), [frames.length]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || shown >= frames.length) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && showMore(), { rootMargin: "800px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, [shown, frames.length, showMore]);

  const columns = useMemo(() => masonry(frames.slice(0, shown), cols), [frames, shown, cols]);
  const photos = useMemo(() => frames.map((f) => f.photo), [frames]);
  const sources = useMemo(() => frames.map((f) => ({ event: f.event, index: f.index })), [frames]);

  // The same function for every photo, or each step in the viewer would redraw the wall
  const show = useRef(viewer.show);
  useEffect(() => {
    show.current = viewer.show;
  });
  const onOpen = useCallback((index: number) => show.current(index), []);

  return (
    <>
      <div className="flex items-start gap-1.5 sm:gap-2">
        {columns.map((column, c) => (
          <div key={c} className="flex min-w-0 flex-1 flex-col gap-1.5 sm:gap-2">
            {column.map(({ frame, at }) => (
              <PhotoFrame
                key={`${frame.event.slug}-${frame.index}`}
                photo={frame.photo}
                index={at}
                detail={showEvent ? frame.event.title : undefined}
                onOpen={onOpen}
                sizes="(min-width: 1480px) 350px, (min-width: 1280px) 25vw, (min-width: 640px) 33vw, 50vw"
              />
            ))}
          </div>
        ))}
      </div>

      {shown < frames.length && (
        <div ref={sentinel} className="flex justify-center py-10">
          <button type="button" onClick={showMore} className="btn-line">
            Show more ({frames.length - shown} left)
          </button>
        </div>
      )}

      {open !== null && (
        <Suspense fallback={<ViewerLoading />}>
          <LazyLightbox
            event={frames[open].event}
            photos={photos}
            sources={sources}
            startIndex={open}
            onIndexChange={viewer.show}
            onClose={viewer.close}
          />
        </Suspense>
      )}
    </>
  );
}
