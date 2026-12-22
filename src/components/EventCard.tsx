import { useState } from "react";
import { Link } from "react-router";
import type { Event } from "@/lib/types";
import { placeholder } from "@/lib/data";
import { parseVolumeLabel, describeVolume } from "@/lib/japan";
import { coverScale } from "@/lib/justified";
import { ResponsiveImg } from "./ResponsiveImg";

/** Heights of the four stitch holes of a Japanese binding (四つ目綴じ). */
const STITCHES = ["12%", "37%", "63%", "88%"];

/**
 * An event as a Japanese bound book (和本): the photo is the cover, the
 * stitched binding runs down the right edge (these books open from the
 * right), and a paper title slip (題簽) carries the volume number and theme,
 * 第十六巻 · 縁. The title stands below the book, so nothing covers the photo.
 */
export function EventCard({ event, index }: { event: Event; index: number }) {
  const cover = event.cover ?? event.photos[0]?.src;
  const wide = coverScale(event.photos.find((p) => p.src === cover) ?? {}, 3 / 4);
  const volume = parseVolumeLabel(event.tateText);
  const [loaded, setLoaded] = useState(false);

  return (
    <Link to={`/events/${event.slug}`} className="group block">
      <div className="book relative ml-1 aspect-[4/5] rounded-[3px] bg-card transition-transform duration-300 ease-out group-hover:-translate-y-1.5 sm:aspect-[3/4]">
        <div className="absolute inset-0 overflow-hidden rounded-[3px]" style={{ background: cover ? undefined : placeholder(index) }}>
          {cover && (
            <ResponsiveImg
              src={cover}
              alt=""
              className={`h-full w-full object-cover ${loaded ? "opacity-100" : "opacity-0"}`}
              // Cards sit below the full-screen hero, so none are visible on arrival.
              loading="lazy"
              decoding="async"
              sizes={`(min-width: 1480px) ${Math.round(wide * 330)}px, (min-width: 1280px) ${Math.round(wide * 23)}vw, (min-width: 768px) ${Math.round(wide * 31)}vw, ${Math.round(wide * 46)}vw`}
              onLoad={() => setLoaded(true)}
              ref={(img) => {
                // A cover from the cache can finish before onLoad is attached
                if (!loaded && img?.complete && img.naturalWidth > 0) setLoaded(true);
              }}
            />
          )}

          {/* Binding: the stitched spine of a Japanese book, down the right edge */}
          <div className="absolute inset-y-0 right-0 w-3 border-l border-washi/15 bg-black/45 sm:w-3.5" aria-hidden="true">
            <div className="absolute inset-y-[12%] right-[3px] w-px bg-washi/30" />
            {STITCHES.map((top) => (
              <div key={top} className="absolute right-0 flex -translate-y-1/2 items-center" style={{ top }}>
                <span className="h-[5px] w-[5px] rounded-full border border-washi/50 bg-black/60" />
                <span className="ml-[1px] h-px w-[5px] bg-washi/35" />
              </div>
            ))}
          </div>

          {/* Title slip (題簽): volume and theme on washi paper */}
          {volume && (
            <div
              className="washi absolute left-2 top-2 rounded-[2px] px-1 py-1.5 shadow-[0_2px_10px_rgba(0,0,0,0.45),inset_0_0_0_2px_#efe6d3,inset_0_0_0_3px_rgba(42,36,32,0.55)] sm:left-3 sm:top-3 sm:px-1.5 sm:py-2"
              title={describeVolume(volume) || undefined}
            >
              <span lang="ja" className="tate-brush block font-brush text-[13px] text-[#2a2420] sm:text-sm" aria-hidden="true">
                {event.tateText}
              </span>
              <span className="sr-only">{describeVolume(volume)}</span>
            </div>
          )}

          {/* Group, and the stamp of a hand-picked event */}
          <div className="absolute right-5 top-2 flex flex-col items-end gap-2 sm:right-6 sm:top-3">
            {event.group && <span className="rounded-[2px] bg-black/65 px-2 py-0.5 text-xs font-medium text-white">{event.group}</span>}
            {event.featured && (
              <span className="rounded-[3px] bg-shu px-1 py-1.5 shadow-[0_2px_8px_rgba(0,0,0,0.4)]" title="Hand-picked (厳選)">
                <span lang="ja" aria-hidden="true" className="tate-brush block font-brush text-xs text-washi">厳選</span>
                <span className="sr-only">Hand-picked</span>
              </span>
            )}
          </div>
        </div>
      </div>

      <h3 className="mt-4 line-clamp-3 font-display text-base font-bold leading-snug text-ink decoration-bloom underline-offset-4 group-hover:underline sm:mt-5 sm:text-xl">
        {event.title}
      </h3>
      <p className="mt-1 text-[13px] leading-5 text-muted sm:text-sm">
        {event.date}
        <span className="hidden sm:inline">, </span>
        <span className="block sm:inline">
          {event.photos.length} {event.photos.length === 1 ? "photo" : "photos"}
        </span>
      </p>
      <p className="mt-1.5 hidden text-sm leading-6 text-ink/75 sm:line-clamp-2">{event.subtitle}</p>
    </Link>
  );
}
