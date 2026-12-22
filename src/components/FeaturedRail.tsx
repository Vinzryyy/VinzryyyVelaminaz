import { useEffect, useRef, useState, type CSSProperties, type FocusEvent } from "react";
import { Link } from "react-router";
import type { Event } from "@/lib/types";
import { placeholder } from "@/lib/data";
import { ResponsiveImg } from "./ResponsiveImg";
import { SectionHeading } from "@/components/Tategaki";
import { useSectionLink } from "@/lib/useSectionLink";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Home page row of the events ticked "Featured event" in the admin.
 *
 * On big screens the section stays put and the row slides sideways as you
 * scroll down, so scrolling walks through the cards one by one. That is all
 * CSS (`.rail` in index.css): the browser moves the row along with the page by
 * itself, where a script would always be a moment late. On phones, for people
 * with reduced motion turned on, and in browsers that don't know scroll
 * timelines yet, it's a plain swipeable row.
 */
export function FeaturedRail({ events }: { events: Event[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  // The photos load lazily, but browsers don't fetch the ones sitting off to
  // the side of the row until they slide into view, so cards would arrive
  // blank mid-scroll. Once the section gets close, load them all.
  const [near, setNear] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: "800px 0px" });
    observer.observe(sectionRef.current!);
    return () => observer.disconnect();
  }, []);

  // Tabbing to a card that is still off to the side: scroll the page to the
  // point where that card sits in the middle of the screen. The plain row
  // needs no help, there the browser brings the card into view.
  const showFocusedCard = (e: FocusEvent<HTMLUListElement>) => {
    const section = sectionRef.current!;
    const track = trackRef.current!;
    const card = e.target.closest("li");
    if (!card || !e.target.matches(":focus-visible") || getComputedStyle(track).animationName === "none") return;
    const travel = section.offsetHeight - window.innerHeight;
    const centred = card.offsetLeft - (track.clientWidth - card.offsetWidth) / 2;
    window.scrollTo({ top: section.getBoundingClientRect().top + window.scrollY + Math.min(travel, Math.max(0, centred)) });
  };

  const sectionLink = useSectionLink();

  return (
    <section
      ref={sectionRef}
      aria-labelledby="featured-heading"
      // The cards run to the screen's edge, where the running label would cover them
      data-edge=""
      className="rail"
      style={{ "--cards": events.length } as CSSProperties}
    >
      <div className="rail-length">
        <div className="rail-screen relative overflow-x-clip py-16 sm:py-20 md:flex md:min-h-[100svh] md:flex-col md:justify-center">
          {/* Ambient glow */}
          <div className="pointer-events-none absolute -left-80 top-0 h-[44rem] w-[44rem] bg-[radial-gradient(closest-side,rgb(212_148_90/0.045),transparent)]" />

          <div className="relative mx-auto mb-8 flex w-full max-w-[1400px] items-center justify-between gap-6 px-4 sm:px-6 md:mb-10 md:px-10">
            <SectionHeading jp="厳選" id="featured-heading" title="Featured" className="min-w-0 flex-1" />
            <a href="/#events" onClick={sectionLink("events")} className="btn-line">
              All events
            </a>
          </div>

          {/* Left padding lines the first card up with the heading on wide screens */}
          <ul
            ref={trackRef}
            onFocus={showFocusedCard}
            className="rail-track filmstrip relative flex items-start gap-4 overflow-x-auto px-4 pb-3 sm:gap-5 sm:px-6 md:pl-(--rail-start) md:pr-10"
          >
            {events.map((event, i) => (
              <FeaturedCard key={event.slug} event={event} index={i} total={events.length} eager={near} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function FeaturedCard({
  event,
  index,
  total,
  eager,
}: {
  event: Event;
  index: number;
  total: number;
  eager: boolean;
}) {
  const cover = event.cover ?? event.photos[0]?.src;
  const [loaded, setLoaded] = useState(false);

  return (
    <li className="aspect-[4/3] w-[85vw] shrink-0 sm:w-[70vw] md:aspect-auto md:h-(--card-height) md:w-[calc(var(--card-height)*1.5)]">
      <Link
        to={`/events/${event.slug}`}
        aria-label={`${event.title} — ${event.location}, ${event.date}`}
        className="group relative block h-full w-full overflow-hidden rounded-[3px]"
        style={{ background: placeholder(index) }}
      >
        {cover && (
          <ResponsiveImg
            src={cover}
            alt=""
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            // Cards are 85vw wide on phones and at most 840px wide on desktop.
            sizes="(min-width: 768px) 840px, 85vw"
            onLoad={() => setLoaded(true)}
            className={`absolute inset-0 h-full w-full object-cover ${
              loaded ? "opacity-100" : "opacity-0"
            }`}
          />
        )}

        {/* Dark gradients keep the text readable on bright photos */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/60 to-transparent" />

        {/* Top: position in the row, group */}
        <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 p-4 sm:p-5">
          <span className="font-mono text-[13px] text-white">
            {pad(index + 1)} / {pad(total)}
          </span>
          {event.group && <span className="rounded-[2px] bg-black/65 px-2 py-0.5 text-xs font-medium text-white">{event.group}</span>}
        </div>

        {/* Bottom: title, when, how many photos */}
        <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
          <h3 className="font-display text-xl font-bold leading-tight text-white decoration-bloom underline-offset-4 group-hover:underline sm:text-2xl md:text-3xl">
            {event.title}
          </h3>
          <p className="mt-1 text-sm text-white/90">
            {event.date}, {event.photos.length} {event.photos.length === 1 ? "photo" : "photos"}
          </p>
          {event.subtitle && <p className="mt-0.5 line-clamp-2 text-sm text-white/80">{event.subtitle}</p>}
        </div>
      </Link>
    </li>
  );
}
