import { Link } from "react-router";
import { useRef, useState } from "react";
import type { Event } from "@/lib/types";
import { toKanji, placeholder } from "@/lib/data";
import { parseVolumeLabel, describeVolume } from "@/lib/japan";
import { ResponsiveImg } from "./ResponsiveImg";

/** Heights of the four stitch holes of a Japanese binding (四つ目綴じ). */
const STITCHES = ["12%", "37%", "63%", "88%"];

/**
 * Event card styled as the cover of a Japanese bound book (和本): the photo
 * is the cover, the stitched binding runs down the right edge (these books
 * open from the right), and a paper title slip (題簽) carries the volume
 * number and theme, 第十六巻 · 縁. Text sits at the bottom; on hover the
 * image zooms, the panel slides up and the accent line sweeps.
 */
export function EventCard({
  event,
  index,
}: {
  event: Event;
  index: number;
}) {
  const photoCount = event.photos.length;
  const coverSrc = event.cover ?? event.photos[0]?.src;
  const hasCover = !!coverSrc;
  const volume = parseVolumeLabel(event.tateText);

  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  return (
    <Link
      to={`/events/${event.slug}`}
      className="group relative block aspect-[4/5] cursor-pointer overflow-hidden rounded-xl border border-hairline/60 shadow-[0_4px_20px_rgba(0,0,0,0.3)] transition-all duration-500 active:scale-[0.98] sm:aspect-[3/4] md:shadow-none md:hover:-translate-y-1.5 md:hover:border-bloom/30 md:hover:shadow-[0_20px_60px_rgba(0,0,0,0.6),0_0_50px_rgba(196,112,58,0.1)]"
    >
      {/* Full-bleed cover image with blur-up */}
      {hasCover ? (
        <ResponsiveImg
          ref={imgRef}
          src={coverSrc}
          alt={event.title}
          className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 ease-out group-hover:scale-[1.08] ${
            loaded ? "blur-0 scale-100" : "blur-md scale-105"
          }`}
          // Cards sit below the full-screen hero, so none are visible on arrival.
          loading="lazy"
          decoding="async"
          // The card is portrait, so a landscape cover fills its height and is drawn ~2x the card's width.
          sizes="(min-width: 1480px) 910px, (min-width: 768px) calc(66vw - 80px), calc(188vw - 60px)"
          onLoad={() => setLoaded(true)}
        />
      ) : (
        <div
          className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.08]"
          style={{ background: placeholder(index) }}
        />
      )}

      {/* Gradient overlays — stronger on mobile for readability */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent md:via-black/30 md:transition-opacity md:duration-500 md:group-hover:opacity-0" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/50 to-black/5 opacity-0 md:transition-opacity md:duration-500 md:group-hover:opacity-100" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-transparent" />

      {/* Subtle bloom glow on hover — desktop only */}
      <div className="pointer-events-none absolute -left-20 -top-20 hidden h-40 w-40 rounded-full bg-bloom/20 blur-[60px] transition-opacity duration-700 md:block md:opacity-0 md:group-hover:opacity-100" />

      {/* Binding: the stitched spine of a Japanese book, down the right edge */}
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-3.5 border-l border-washi/10 bg-black/45" aria-hidden="true">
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
          className="washi absolute left-3 top-3 z-10 rounded-[2px] px-1.5 py-2 shadow-[0_2px_10px_rgba(0,0,0,0.45),inset_0_0_0_2px_#efe6d3,inset_0_0_0_3px_rgba(42,36,32,0.55)]"
          title={describeVolume(volume) || undefined}
        >
          <span lang="ja" className="tate-brush block font-brush text-[13px] text-[#2a2420] sm:text-sm" aria-hidden="true">
            {event.tateText}
          </span>
          <span className="sr-only">{describeVolume(volume)}</span>
        </div>
      )}

      {/* Top right: group, photo count in kanji, hand-picked stamp */}
      <div className="absolute right-6 top-3 z-10 flex flex-col items-end gap-2">
        {event.group && (
          <span className="rounded-full border border-white/10 bg-black/50 px-2.5 py-1 font-mono text-xs font-medium uppercase tracking-[0.15em] text-white/80 backdrop-blur-sm transition-colors duration-300 group-hover:border-bloom/20 group-hover:text-white">
            {event.group}
          </span>
        )}
        <span
          className="font-jp text-sm text-gold/70 transition-colors duration-300 group-hover:text-gold"
          aria-label={`${photoCount} photos`}
          role="img"
          lang="ja"
        >
          {toKanji(photoCount)}
        </span>
        {event.featured && (
          <span className="rounded-[3px] bg-shu px-1 py-1.5 shadow-[0_2px_8px_rgba(0,0,0,0.4)]" title="Hand-picked (厳選)">
            <span lang="ja" aria-hidden="true" className="tate-brush block font-brush text-xs text-washi">厳選</span>
            <span className="sr-only">Featured</span>
          </span>
        )}
      </div>

      {/* Bottom text overlay — always visible on mobile, slides up on desktop hover */}
      <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col gap-1.5 rounded-b-xl pb-5 pl-5 pr-8 pt-10 md:translate-y-3 md:transition-transform md:duration-500 md:ease-out md:group-hover:translate-y-0">
        {/* Location / date */}
        <p className="font-mono text-xs tracking-[0.04em] text-white/80 md:text-white/75 md:transition-colors md:duration-300 md:group-hover:text-white/90">
          {event.location} &middot; {event.date}
        </p>

        {/* Title */}
        <h3 className="font-display text-lg font-bold leading-tight text-white md:text-white/90 md:transition-colors md:duration-300 md:group-hover:text-white">
          {event.title}
        </h3>

        {/* Subtitle — always visible on mobile, revealed on hover on desktop */}
        <p className="line-clamp-2 text-[13px] leading-relaxed text-white/60 md:max-h-0 md:opacity-0 md:transition-all md:duration-400 md:group-hover:max-h-12 md:group-hover:opacity-100">
          {event.subtitle}
        </p>

        {/* Accent line + view CTA */}
        <div className="mt-1.5 flex items-center gap-3">
          <div className="h-px flex-1 origin-left bg-gradient-to-r from-bloom/50 via-bloom/20 to-transparent md:scale-x-0 md:transition-transform md:duration-600 md:group-hover:scale-x-100" />
          <span className="font-mono text-xs tracking-wider text-bloom md:translate-x-4 md:opacity-0 md:transition-all md:duration-300 md:group-hover:translate-x-0 md:group-hover:opacity-100">
            View &rarr;
          </span>
        </div>
      </div>
    </Link>
  );
}
