import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { getEvent, getNextEvent, getPrevEvent } from "@/lib/data";
import { useDocumentHead } from "@/lib/useDocumentHead";
import { FactsPanel } from "@/components/FactsPanel";
import { PhotoGrid } from "@/components/PhotoGrid";
import { ResponsiveImg } from "@/components/ResponsiveImg";
import { ViewerLoading } from "@/components/ViewerLoading";
import type { Event, Photo } from "@/lib/types";
import { memberSlug, namesInPhotos } from "@/lib/members";
import { usePhotoViewer } from "@/lib/usePhotoViewer";
import { withReadableTitles } from "@/lib/photoTitle";
import { parseVolumeLabel } from "@/lib/japan";
import { LazyLightbox } from "@/components/LazyLightbox";
import { BrushVertical, Reading } from "@/components/Tategaki";
import { MagazineLayout, FilmstripLayout, MasonryLayout, SpotlightLayout, FullbleedLayout, TimelineLayout, PolaroidLayout, HoneycombLayout, DiagonalLayout, SplitScrollLayout, CarouselLayout, StackedLayout, MosaicLayout, InfiniteLayout, type LayoutProps } from "@/components/EventLayouts";
import NotFound from "@/pages/NotFound";

export default function EventPage() {
  const { slug } = useParams<{ slug: string }>();
  // The cover's shape, read once it loads: older photos were saved without a width and height.
  const [measuredCover, setMeasuredCover] = useState<{ src: string; portrait: boolean } | null>(null);

  const event = slug ? getEvent(slug) : undefined;

  // `?photo=12` in a shared link opens that photo straight away
  const viewer = usePhotoViewer(event?.photos.length ?? 0, true);
  // The same function for every photo, or each step in the viewer would redraw them all
  const show = useRef(viewer.show);
  useEffect(() => {
    show.current = viewer.show;
  });
  const openPhoto = useCallback((index: number) => show.current(index), []);

  const jsonLd = useMemo(() => event ? {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.subtitle,
    location: { "@type": "Place", name: event.location },
    image: event.cover ?? event.photos[0]?.src
      ? `https://vinzryyy-velaminaz.vercel.app${event.cover ?? event.photos[0]?.src}`
      : undefined,
    url: `https://vinzryyy-velaminaz.vercel.app/events/${event.slug}`,
    organizer: { "@type": "Person", name: "Vinzryyy" },
    performer: event.group ? { "@type": "PerformingGroup", name: event.group } : undefined,
    numberOfItems: event.photos.length,
  } : undefined, [event]);

  useDocumentHead({
    title: event ? (event.seoTitle || `${event.title} — VinzryyySaga`) : "Not Found — VinzryyySaga",
    description: event?.seoDescription || event?.subtitle,
    ogImage: event?.cover ?? event?.photos[0]?.src,
    jsonLd,
  });

  const coverSrc = event?.cover ?? event?.photos[0]?.src;
  // File-name titles ("IMG_6331") swapped for readable ones, for alt text and captions
  const shownEvent = useMemo(() => (event ? { ...event, photos: withReadableTitles(event) } : undefined), [event]);
  const members = useMemo(() => (event ? namesInPhotos(event.photos, event.title) : []), [event]);

  if (!event || !shownEvent) return <NotFound />;

  const volume = parseVolumeLabel(event.tateText);
  const volumeCaption = volume && (
    <>
      {volume.volume != null && <span className="block whitespace-nowrap">Vol. {volume.volume}</span>}
      {volume.themeGloss && <Reading jp={volume.theme} className="block whitespace-nowrap" />}
    </>
  );

  // The banner is far wider than a portrait photo, so cropping one to fit leaves
  // a thin band through the middle and cuts the face off. On wider screens a
  // portrait cover is shown whole instead, over a blurred copy of itself.
  const coverPhoto = event.photos.find((p) => p.src === coverSrc);
  const coverIsPortrait =
    measuredCover && measuredCover.src === coverSrc
      ? measuredCover.portrait
      : (coverPhoto?.height ?? 0) > (coverPhoto?.width ?? Infinity);

  const prevEvent = getPrevEvent(event.slug);
  const nextEvent = getNextEvent(event.slug);

  return (
    <div>
      {/* ── Cover hero ─────────────────────────────────────────── */}
      {coverSrc && (
        <section
          // Tall enough for nearly all of a 3:2 photo, but the title below stays on the first screen
          className={`relative overflow-hidden md:aspect-auto md:h-[min(66vw,74svh)] md:min-h-[340px] ${coverIsPortrait ? "aspect-[4/5]" : "aspect-[3/2]"}`}
        >
          <ResponsiveImg
            src={coverSrc}
            alt={event.title}
            width={1920}
            height={1080}
            decoding="async"
            fetchPriority="high"
            onLoad={(e) => {
              const img = e.currentTarget;
              setMeasuredCover({ src: coverSrc, portrait: img.naturalHeight > img.naturalWidth });
            }}
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${
              coverIsPortrait
                ? "object-[50%_35%] md:scale-110 md:opacity-40 md:blur-2xl"
                : "object-[50%_30%]"
            }`}
            style={event.coverFocus && !coverIsPortrait ? { objectPosition: event.coverFocus } : undefined}
            // Behind a portrait cover it's only a blur, for which a small copy will do.
            sizes={coverIsPortrait ? "(min-width: 768px) 20vw, 100vw" : "100vw"}
          />
          {coverIsPortrait && (
            <div className="pointer-events-none absolute inset-0 hidden px-10 md:block" aria-hidden="true">
              <div className="mx-auto h-full max-w-[1400px]">
                <ResponsiveImg
                  src={coverSrc}
                  alt=""
                  width={coverPhoto?.width}
                  height={coverPhoto?.height}
                  loading="lazy"
                  decoding="async"
                  className="mx-auto h-full w-auto object-contain"
                  sizes="(min-width: 768px) 50vh, 0px"
                />
              </div>
            </div>
          )}
          {/* Dark only at the edges: behind the menu, and where the photo meets the page */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-sumi/70 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[18%] bg-gradient-to-t from-sumi to-transparent" />
        </section>
      )}

      {/* ── Title: under the photo, so it never covers a face ──── */}
      <header className={`relative z-10 px-4 sm:px-6 md:px-10 ${coverSrc ? "pt-3 sm:pt-4" : "pt-24"}`}>
        <div className="mx-auto max-w-[1400px]">
          <Link to="/" state={{ scrollTo: "events" }} className="btn-line mb-3 pl-3 sm:mb-4">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            All events
          </Link>
          {event.group && <p className="mb-1 text-[15px] font-medium text-sakura">{event.group}</p>}
          <h1 className="fluid-display-lg font-display font-bold text-ink">{event.title}</h1>
        </div>
      </header>

      {/* ── What, where and when ───────────────────────────────── */}
      <section data-edge={volume?.themeGloss ? volume.theme : ""} className="px-4 pb-8 pt-4 sm:px-6 sm:pb-12 sm:pt-10 md:px-10">
        <div className="mx-auto max-w-[1400px]">
          <div className="flex gap-8 lg:gap-12">
            {/* Volume label, big and vertical: 第十六巻 beside the theme, 縁 */}
            {volume && (
              <div className="hidden shrink-0 flex-col items-center gap-3 md:flex">
                <div className="flex items-start gap-2">
                  {volume.theme && <BrushVertical text={volume.theme} className="text-6xl leading-none text-gold lg:text-7xl" />}
                  {volume.volumeKanji && (
                    <BrushVertical text={volume.volumeKanji} oneColumn className="pt-1 text-xl leading-none text-ink/70" />
                  )}
                </div>
                <p className="text-center text-[13px] leading-5 text-muted">{volumeCaption}</p>
              </div>
            )}

            <div className="grid flex-1 content-start gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16">
              <div>
                {/* Phones: the same label, small and across */}
                {volume && (
                  <div className="mb-3 flex items-center gap-3 md:hidden">
                    <span lang="ja" className="font-brush text-[1.75rem] leading-none text-gold">{event.tateText}</span>
                    <p className="text-[13px] leading-5 text-muted">{volumeCaption}</p>
                  </div>
                )}
                <p className="max-w-[62ch] text-[15px] leading-7 text-ink/85 sm:text-base">{event.description}</p>
              </div>
              <FactsPanel event={event} />
            </div>
          </div>
        </div>
      </section>

      {/* ── Photos ─────────────────────────────────────────────── */}
      <section data-edge="枠" aria-labelledby="photos-heading" className="px-4 pb-14 sm:px-6 sm:pb-20 md:px-10">
        <div className="mx-auto max-w-[1400px]">
          <div className="mb-4 flex items-center gap-3 sm:mb-6">
            <span className="font-brush text-3xl leading-none text-gold" lang="ja" aria-hidden="true">枠</span>
            <h2 id="photos-heading" className="font-display text-xl font-bold text-ink sm:text-2xl">
              {event.photos.length} {event.photos.length === 1 ? "photo" : "photos"}
            </h2>
          </div>
          <EventPhotos event={shownEvent} onOpen={openPhoto} />
        </div>
      </section>

      {/* ── Who to see next: the members in it, then the neighbouring events ── */}
      <section className="border-t border-hairline px-4 py-10 sm:px-6 sm:py-14 md:px-10">
        <div className="mx-auto max-w-[1400px]">
          {members.length > 0 && (
            <div className="mb-10 sm:mb-14">
              <h2 className="mb-4 font-display text-xl font-bold text-ink sm:text-2xl">More photos of</h2>
              <ul className="swipe-row">
                {members.map((name) => (
                  <li key={name}>
                    <Link to={`/oshi/${memberSlug(name)}`} className="btn-line">{name}</Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <nav className="grid gap-3 sm:grid-cols-2 sm:gap-5" aria-label="Other events">
            <NeighbourEvent event={prevEvent} label="Previous event" />
            <NeighbourEvent event={nextEvent} label="Next event" next />
          </nav>
        </div>
      </section>

      {/* ── Lightbox (code-split) ─────────────────────────────── */}
      {viewer.index !== null && (
        <Suspense fallback={<ViewerLoading />}>
          <LazyLightbox
            event={event}
            photos={shownEvent.photos}
            startIndex={viewer.index}
            onIndexChange={viewer.show}
            onClose={viewer.close}
          />
        </Suspense>
      )}
    </div>
  );
}

/** Link to the event before or after this one, with its cover. */
function NeighbourEvent({ event, label, next = false }: { event: Event; label: string; next?: boolean }) {
  const cover = event.cover ?? event.photos[0]?.src;
  return (
    <Link
      to={`/events/${event.slug}`}
      className={`group flex items-center gap-4 rounded-[3px] bg-card p-3 pr-4 transition-colors duration-200 hover:bg-hairline ${next ? "sm:flex-row-reverse sm:pl-4 sm:pr-3 sm:text-right" : ""}`}
    >
      {cover && (
        <span className="block h-24 w-[4.5rem] shrink-0 overflow-hidden rounded-[2px]">
          <ResponsiveImg src={cover} alt="" className="h-full w-full object-cover" loading="lazy" decoding="async" sizes="144px" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-muted">{label}</span>
        <span className="mt-0.5 line-clamp-2 font-display text-lg font-bold leading-snug text-ink decoration-bloom underline-offset-4 group-hover:underline sm:text-xl">
          {event.title}
        </span>
      </span>
    </Link>
  );
}

/* ── Layout renderer map ─────────────────────────────────────────── */

const LAYOUT_MAP: Record<string, React.ComponentType<LayoutProps>> = {
  magazine: MagazineLayout,
  filmstrip: FilmstripLayout,
  masonry: MasonryLayout,
  spotlight: SpotlightLayout,
  fullbleed: FullbleedLayout,
  timeline: TimelineLayout,
  polaroid: PolaroidLayout,
  honeycomb: HoneycombLayout,
  diagonal: DiagonalLayout,
  splitscroll: SplitScrollLayout,
  carousel: CarouselLayout,
  stacked: StackedLayout,
  mosaic: MosaicLayout,
  infinite: InfiniteLayout,
};

/* ── Sequence detection (mirrors PhotoGrid logic) ────────────────── */

const ROMAN = /\s+(?:[IVXLCDM]+|\d+)$/;
function seqKey(p: Photo): string | null {
  if (p.sequence) return p.sequence;
  const m = p.title.match(ROMAN);
  return m ? p.title.slice(0, m.index!).trim() : null;
}

interface SeqGroup { name: string; display: string; indices: number[] }

function findSequences(photos: Photo[]): SeqGroup[] {
  const groups: SeqGroup[] = [];
  let i = 0;
  while (i < photos.length) {
    const key = seqKey(photos[i]);
    if (key) {
      const indices: number[] = [];
      const display = photos[i].sequenceDisplay ?? "filmstrip";
      while (i < photos.length && seqKey(photos[i]) === key) {
        indices.push(i);
        i++;
      }
      if (indices.length >= 2) {
        groups.push({ name: key, display, indices });
      }
    } else {
      i++;
    }
  }
  return groups;
}

/* ── Smart photo renderer ────────────────────────────────────────── */

function EventPhotos({ event, onOpen }: { event: Event; onOpen: (idx: number) => void }) {
  const layout = event.layout ?? "classic";
  const disableGrouping = event.disableGrouping ?? false;
  const groupedInLayout = event.groupedInLayout ?? false;

  const { sequences, ungroupedPhotos, ungroupedMap } = useMemo(() => {
    if (disableGrouping) {
      return {
        sequences: [] as SeqGroup[],
        ungroupedPhotos: event.photos,
        ungroupedMap: event.photos.map((_, i) => i),
      };
    }

    const seqs = findSequences(event.photos);
    const groupedIndices = new Set(seqs.flatMap((s) => s.indices));

    // Ungrouped: photos not in any sequence
    const uPhotos: Photo[] = [];
    const uMap: number[] = [];
    event.photos.forEach((p, i) => {
      if (!groupedIndices.has(i) || groupedInLayout) {
        uPhotos.push(p);
        uMap.push(i); // map local index → global index for lightbox
      }
    });

    return { sequences: seqs, ungroupedPhotos: uPhotos, ungroupedMap: uMap };
  }, [event.photos, disableGrouping, groupedInLayout]);

  // The classic layout labels the groups itself and keeps the event's own order
  if (layout === "classic" && !groupedInLayout) {
    return <PhotoGrid photos={event.photos} grouped={!disableGrouping} onOpen={onOpen} />;
  }

  // Render sequences first, then ungrouped in selected layout
  const LayoutComponent = layout === "classic" ? null : LAYOUT_MAP[layout];

  return (
    <div className="space-y-8">
      {/* Sequences */}
      {sequences.map((seq) => (
        <PhotoGrid
          key={seq.name}
          photos={seq.indices.map((i) => event.photos[i])}
          onOpen={(localIdx) => onOpen(seq.indices[localIdx])}
        />
      ))}

      {/* Ungrouped photos in selected layout */}
      {ungroupedPhotos.length > 0 && (
        <>
          {sequences.length > 0 && ungroupedPhotos.length > 0 && (
            <div className="h-px bg-hairline" />
          )}

          {LayoutComponent ? (
            <LayoutComponent
              photos={ungroupedPhotos}
              onOpen={(localIdx) => onOpen(ungroupedMap[localIdx])}
            />
          ) : (
            <PhotoGrid
              photos={ungroupedPhotos}
              onOpen={(localIdx) => onOpen(ungroupedMap[localIdx])}
            />
          )}
        </>
      )}
    </div>
  );
}
