import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import type { Photo, SequenceDisplay } from "@/lib/types";
import { justifiedRows, photoShape } from "@/lib/justified";
import { memberSlug, namesInTitle } from "@/lib/members";
import { useByWidth } from "@/lib/useByWidth";
import { PhotoFrame } from "./PhotoFrame";
import { ResponsiveImg } from "./ResponsiveImg";

/* ── Sequence detection ──────────────────────────────────────────
 *
 * A photo's sequence group is determined by:
 *   1. An explicit `sequence` field (set via admin), OR
 *   2. Auto-detection from the title prefix before a trailing
 *      roman numeral / number (e.g. "Cole I" → "Cole").
 * ──────────────────────────────────────────────────────────────── */

const ROMAN = /\s+(?:[IVXLCDM]+|\d+)$/;

function sequenceKey(photo: Photo): string | null {
  if (photo.sequence) return photo.sequence;
  const m = photo.title.match(ROMAN);
  return m ? photo.title.slice(0, m.index!).trim() : null;
}

/* ── Segments ────────────────────────────────────────────────────
 *
 * The photo list, in its own order, split into:
 *   "rows"      — photos in rows; with a label when they belong together
 *   the others  — a sequence the admin gave its own display
 * ──────────────────────────────────────────────────────────────── */

type IndexedPhoto = { photo: Photo; globalIdx: number };

interface Segment {
  display: "rows" | SequenceDisplay;
  label?: string;
  photos: IndexedPhoto[];
}

function buildSegments(photos: Photo[], grouped: boolean): Segment[] {
  const all = photos.map((photo, globalIdx) => ({ photo, globalIdx }));
  if (!grouped) return [{ display: "rows", photos: all }];

  const segments: Segment[] = [];
  let i = 0;
  while (i < all.length) {
    const key = sequenceKey(all[i].photo);
    let end = i + 1;
    while (key && end < all.length && sequenceKey(all[end].photo) === key) end++;
    const run = all.slice(i, end);
    const last = segments[segments.length - 1];
    if (key && run.length >= 2) segments.push({ display: run[0].photo.sequenceDisplay ?? "rows", label: key, photos: run });
    else if (last && !last.label) last.photos.push(...run);
    else segments.push({ display: "rows", photos: run });
    i = end;
  }
  return segments;
}

/** Camera settings, for the second line under a photo's name. */
function cameraLine(photo: Photo): string {
  return [photo.lens, photo.aperture, photo.shutter, photo.iso != null ? `ISO ${photo.iso}` : null].filter(Boolean).join(", ");
}

/* ── Rows ────────────────────────────────────────────────────────── */

/** Width ÷ height to aim for: about two landscape photos in a row on phones, three or four on laptops. */
const rowShape = (width: number) => (width >= 1024 ? 5.2 : width >= 640 ? 3.6 : 2.4);
/** Every fourth row: one landscape photo on phones, two on laptops. */
const bigRowShape = (width: number) => (width >= 1024 ? 3 : 1.6);

/** Whole photos in rows that fill the width, in the event's own order. */
function PhotoRows({ items, onOpen }: { items: IndexedPhoto[]; onOpen: (index: number) => void }) {
  const full = useByWidth(rowShape);
  const big = useByWidth(bigRowShape);
  const rows = useMemo(() => justifiedRows(items.map(({ photo }) => photoShape(photo)), full, big), [items, full, big]);

  return (
    <div className="space-y-1 sm:space-y-1.5">
      {rows.map((row) => (
        // No taller than the screen: a single portrait photo doesn't fill a laptop's width
        <div key={row.start} className="mx-auto flex gap-1 sm:gap-1.5" style={{ maxWidth: `calc(${row.shape} * min(84svh, 46rem))` }}>
          {items.slice(row.start, row.end).map(({ photo, globalIdx }) => {
            const share = photoShape(photo) / row.shape;
            return (
              <PhotoFrame
                key={globalIdx}
                photo={photo}
                index={globalIdx}
                detail={cameraLine(photo)}
                onOpen={onOpen}
                sizes={`(min-width: 1480px) ${Math.round(share * 1400)}px, ${Math.ceil(share * 100)}vw`}
                style={{ flex: `${photoShape(photo)} 1 0%` }}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

/* ── Sequence label ──────────────────────────────────────────────── */

/** "Cole, 4 photos". A member's name leads to every photo of them. */
function SequenceLabel({ label, count }: { label: string; count: number }) {
  const isMember = namesInTitle(label)[0] === label;
  return (
    <div className="flex items-baseline gap-3">
      <h3 className="font-display text-lg font-semibold text-ink">
        {isMember ? (
          <Link to={`/oshi/${memberSlug(label)}`} className="underline decoration-ink/30 underline-offset-4 transition-colors hover:decoration-bloom">
            {label}
          </Link>
        ) : (
          label
        )}
      </h3>
      <span className="text-sm text-muted">{count} photos</span>
    </div>
  );
}

/* ── Stack — best shot with "1/6" badge ──────────────────────────── */

const THIRD = "(min-width: 1480px) 464px, (min-width: 640px) 33vw, 100vw";

function StackView({
  items,
  label,
  onOpen,
}: {
  items: IndexedPhoto[];
  label: string;
  onOpen: (index: number) => void;
}) {
  const best = items[0];
  return (
    <div className="space-y-3">
      <SequenceLabel label={label} count={items.length} />
      <div className="grid gap-1 grid-cols-1 sm:grid-cols-3">
        <div className="relative">
          <PhotoFrame photo={best.photo} index={best.globalIdx} crop="aspect-[4/3] sm:aspect-[3/2]" sizes={THIRD} onOpen={onOpen} />
          {/* Stack badge */}
          <div className="pointer-events-none absolute left-2.5 bottom-2.5 z-10 flex items-center gap-1.5 rounded-full border border-white/20 bg-sumi/85 px-2.5 py-1">
            <svg className="h-3 w-3 text-ink/80" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
            <span className="font-mono text-xs font-semibold text-ink">1/{items.length}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Filmstrip — one row that swipes sideways ────────────────────── */

/** Whole photos at one height. A strip shorter than the page grows to fill it. */
function FilmstripView({
  items,
  label,
  onOpen,
}: {
  items: IndexedPhoto[];
  label: string;
  onOpen: (index: number) => void;
}) {
  return (
    <div className="space-y-3">
      <SequenceLabel label={label} count={items.length} />
      <div className="filmstrip photo-strip -mx-4 flex scroll-px-4 gap-1 overflow-x-auto px-4 pb-2 [--strip:14rem] sm:-mx-6 sm:scroll-px-6 sm:gap-1.5 sm:px-6 sm:[--strip:19rem] md:-mx-10 md:scroll-px-10 md:px-10">
        {items.map(({ photo, globalIdx }) => {
          const shape = photoShape(photo);
          return (
            <PhotoFrame
              key={globalIdx}
              photo={photo}
              index={globalIdx}
              detail={cameraLine(photo)}
              onOpen={onOpen}
              sizes={`(min-width: 640px) ${Math.round(shape * 304)}px, ${Math.round(shape * 224)}px`}
              style={{ flex: `${shape} 0 calc(${shape} * var(--strip))`, maxWidth: `calc(${shape} * var(--strip) * 1.6)` }}
            />
          );
        })}
      </div>
    </div>
  );
}

/* ── Slideshow — crossfading single cell ─────────────────────────── */

function SlideshowView({
  items,
  label,
  onOpen,
}: {
  items: IndexedPhoto[];
  label: string;
  onOpen: (index: number) => void;
}) {
  const [current, setCurrent] = useState(0);
  const timerRef = useRef<number | undefined>(undefined);

  const advance = useCallback(() => {
    setCurrent((c) => (c + 1) % items.length);
  }, [items.length]);

  useEffect(() => {
    timerRef.current = window.setInterval(advance, 3000);
    return () => clearInterval(timerRef.current);
  }, [advance]);

  const cur = items[current];

  return (
    <div className="space-y-3">
      <SequenceLabel label={label} count={items.length} />
      <div className="grid gap-1 grid-cols-1 sm:grid-cols-3">
        <button
          className="photo-frame group relative w-full cursor-pointer overflow-hidden border border-hairline bg-card p-0 text-left aspect-[4/3] sm:aspect-[3/2]"
          onClick={() => onOpen(cur.globalIdx)}
          aria-label={`View ${label} sequence`}
        >
          {/* All images stacked, current visible */}
          {items.map(({ photo, globalIdx }, idx) => (
            photo.src && (
              <ResponsiveImg
                key={globalIdx}
                src={photo.src}
                alt={photo.title}
                decoding="async"
                loading="lazy"
                sizes={THIRD}
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-[1500ms] ease-in-out ${
                  idx === current ? "opacity-100" : "opacity-0"
                }`}
              />
            )
          ))}

          {/* Counter + progress dots */}
          <div className="absolute bottom-2.5 left-2.5 z-10 flex items-center gap-2">
            <span className="rounded-full border border-white/20 bg-sumi/85 px-2.5 py-1 font-mono text-xs font-semibold text-ink/80">
              {current + 1}/{items.length}
            </span>
            <div className="flex gap-1">
              {items.map((_, idx) => (
                <div
                  key={idx}
                  className={`h-1 w-1 rounded-full transition-colors duration-300 ${
                    idx === current ? "bg-white" : "bg-white/30"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Hover veil */}
          <div className="frame-veil pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-sumi/85 via-transparent to-transparent p-4 opacity-0 transition-opacity duration-300" aria-hidden="true">
            <h4 className="font-display text-sm font-semibold text-ink">{cur.photo.title}</h4>
          </div>
        </button>
      </div>
    </div>
  );
}

/* ── Collage — mosaic of up to 6 shots ───────────────────────────── */

function CollageView({
  items,
  label,
  onOpen,
}: {
  items: IndexedPhoto[];
  label: string;
  onOpen: (index: number) => void;
}) {
  // Layout: first image large, rest smaller in a grid beside/below it
  const hero = items[0];
  const rest = items.slice(1, 5); // max 4 supporting images
  const overflow = items.length > 5 ? items.length - 5 : 0;

  return (
    <div className="space-y-3">
      <SequenceLabel label={label} count={items.length} />
      <div className="grid gap-1 grid-cols-2 sm:grid-cols-4 sm:grid-rows-2" style={{ gridAutoRows: "1fr" }}>
        {/* Hero — spans 2 cols and 2 rows */}
        <div className="relative col-span-2 row-span-2">
          <PhotoFrame
            photo={hero.photo}
            index={hero.globalIdx}
            crop="aspect-square"
            sizes="(min-width: 1480px) 1050px, (min-width: 640px) 75vw, 150vw"
            onOpen={onOpen}
          />
        </div>

        {/* Supporting images */}
        {rest.map(({ photo, globalIdx }, idx) => (
          <div key={globalIdx} className="relative">
            <PhotoFrame
              photo={photo}
              index={globalIdx}
              crop="aspect-square"
              sizes="(min-width: 1480px) 520px, (min-width: 640px) 38vw, 75vw"
              onOpen={onOpen}
            />
            {/* Overflow badge on last visible tile */}
            {idx === rest.length - 1 && overflow > 0 && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/50">
                <span className="font-display text-2xl font-bold text-white">
                  +{overflow}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Main PhotoGrid ──────────────────────────────────────────────── */

/**
 * An event's photos, whole and in the event's own order, which is also the
 * order the viewer pages through. Runs of the same name ("Cole I", "Cole II")
 * get a label unless `grouped` is off.
 */
export function PhotoGrid({
  photos,
  onOpen,
  grouped = true,
}: {
  photos: Photo[];
  onOpen: (index: number) => void;
  grouped?: boolean;
}) {
  const segments = useMemo(() => buildSegments(photos, grouped), [photos, grouped]);

  return (
    <div className="space-y-10">
      {segments.map(({ display, label, photos: items }) => {
        const key = items[0]?.globalIdx ?? 0;
        if (!label) return <PhotoRows key={key} items={items} onOpen={onOpen} />;
        switch (display) {
          case "stack":
            return <StackView key={key} items={items} label={label} onOpen={onOpen} />;
          case "slideshow":
            return <SlideshowView key={key} items={items} label={label} onOpen={onOpen} />;
          case "collage":
            return <CollageView key={key} items={items} label={label} onOpen={onOpen} />;
          case "filmstrip":
            return <FilmstripView key={key} items={items} label={label} onOpen={onOpen} />;
          default:
            return (
              <div key={key} className="space-y-3">
                <SequenceLabel label={label} count={items.length} />
                <PhotoRows items={items} onOpen={onOpen} />
              </div>
            );
        }
      })}
    </div>
  );
}
