import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { Link } from "react-router";
import { getAllEvents, getGroupNames, countForGroup, ALL_GROUPS } from "@/lib/data";
import { heroPhotos, type HeroSet } from "@/content/heroPhotos";
import { largestCopy } from "@/lib/imageVariants";
import { getPageContent } from "@/lib/pageContent";
import { photoShape } from "@/lib/justified";
import { useDocumentHead } from "@/lib/useDocumentHead";
import { useGroupFilter } from "@/lib/useGroupFilter";
import { useSectionLink } from "@/lib/useSectionLink";
import { EventCard } from "@/components/EventCard";
import { FeaturedRail } from "@/components/FeaturedRail";
import { GroupFilter } from "@/components/GroupFilter";
import { HighlightedText } from "@/components/HighlightedText";
import { ResponsiveImg } from "@/components/ResponsiveImg";
import { BrushVertical, SectionHeading } from "@/components/Tategaki";
import { currentSeason, gloss, monthOf, reiwaYear, SEASONS } from "@/lib/japan";
import { dayKey, frameOfTheDay, getAllFrames } from "@/lib/frames";

/** Phones held upright get the tall photo, every other screen the wide one. */
const TALL_SCREEN = "(max-aspect-ratio: 3/4)";

/** One hero photo, in the version that suits the screen. */
function HeroPicture({ set, className }: { set: HeroSet; className: string }) {
  return (
    <picture>
      <source media={TALL_SCREEN} srcSet={largestCopy(set.tall)} />
      <img
        src={largestCopy(set.wide)}
        alt=""
        aria-hidden="true"
        decoding="async"
        fetchPriority="high"
        style={{ "--wide": set.wideFocus ?? "50% 50%", "--tall": set.tallFocus ?? "50% 50%" } as CSSProperties}
        className={`hero-photo object-cover ${className}`}
      />
    </picture>
  );
}

/**
 * Crossfade hook: keeps current + next image layered.
 * Fades next in over `duration` ms, then promotes it to current.
 * Starts on the first curated set and moves through the list in order.
 * Every rotation downloads a full-size photo, so it only rotates while the
 * hero is on screen, and only fades once the new photo has arrived.
 */
function useCrossfade(interval: number, duration: number, heroRef: RefObject<HTMLElement | null>) {
  const [current, setCurrent] = useState<HeroSet>(heroPhotos[0]);
  const [next, setNext] = useState<HeroSet | null>(null);
  const [fading, setFading] = useState(false);
  const timeoutRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (heroPhotos.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let heroVisible = true;
    let cancelled = false;
    let position = 0;
    const hero = heroRef.current;
    const observer = new IntersectionObserver(([entry]) => {
      heroVisible = entry.isIntersecting;
      // The slow zoom rests as well while nobody can see it (.hero-away)
      hero?.classList.toggle("hero-away", !heroVisible);
    });
    if (hero) observer.observe(hero);

    const id = setInterval(() => {
      if (!heroVisible || document.hidden) return;
      position = (position + 1) % heroPhotos.length;
      const incoming = heroPhotos[position];
      const img = new Image();
      img.src = largestCopy(window.matchMedia(TALL_SCREEN).matches ? incoming.tall : incoming.wide);
      img.decode().catch(() => {}).then(() => {
        if (cancelled) return;
        setNext(incoming);
        // Trigger fade on next frame so the new img element is in DOM at opacity 0
        requestAnimationFrame(() => setFading(true));
        // After transition completes, promote next → current
        timeoutRef.current = window.setTimeout(() => {
          setCurrent(incoming);
          setNext(null);
          setFading(false);
        }, duration);
      });
    }, interval);

    return () => {
      cancelled = true;
      observer.disconnect();
      clearInterval(id);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [interval, duration, heroRef]);

  return { current, next, fading };
}

export default function Home() {
  const events = getAllEvents();
  const sectionLink = useSectionLink();

  const heroRef = useRef<HTMLElement>(null);
  const { current, next, fading } = useCrossfade(25_000, 2000, heroRef);
  const content = useMemo(() => getPageContent(), []);

  const groups = getGroupNames(events);
  const [group, setGroup] = useGroupFilter(groups);
  const visibleEvents = group === ALL_GROUPS ? events : events.filter((e) => e.group === group);
  const visiblePhotos = visibleEvents.reduce((n, e) => n + e.photos.length, 0);
  const featuredEvents = useMemo(() => events.filter((e) => e.featured), [events]);

  // The two photos beside the profile, with their sizes, so they can be shown whole
  const profilePhotos = useMemo(() => {
    const all = events.flatMap((e) => e.photos);
    return [current.left, current.right].map((src) => all.find((p) => p.src === src) ?? { title: "", story: "", src });
  }, [events, current]);
  const profileShape = profilePhotos.reduce((n, p) => n + photoShape(p), 0);

  useDocumentHead({
    title: "VinzryyySaga — Event Photography",
    description: "Idol stage shows, fan meets and behind-the-scenes moments from JKT48, KLP48 and Quadlips — photographed by a fan with a camera.",
    ogImage: "/og-cover.jpg",
  });

  // Today in the Japanese calendar, for the hero: 令和八年 師走 · 冬
  const today = useMemo(() => new Date(), []);
  const season = SEASONS[currentSeason()];
  const japaneseDate = `${reiwaYear(today.getFullYear())} ${monthOf(today).kanji} · ${season.kanji}`;
  const heroGloss = gloss(content.hero.verticalKanji);

  // Today's frame (今日の一枚): one photo from the archive, the same for everyone today
  const todaysFrame = useMemo(() => frameOfTheDay(getAllFrames(events), dayKey(today)), [events, today]);

  return (
    <>
      {/* ── Hero ──────────────────────────────────────────────── */}
      <section ref={heroRef} data-edge="" className="relative flex h-[100svh] min-h-[480px] flex-col overflow-hidden sm:min-h-[600px]">
        {/* Background photo, drifting slowly. The next one fades in on top; the key
            keeps its element when it takes over, so nothing loads twice or flashes. */}
        {[current, next].map(
          (set) =>
            set && (
              <HeroPicture
                key={set.wide}
                set={set}
                className={`hero-bg pointer-events-none absolute inset-0 h-[120%] w-full ${
                  set === next ? `transition-opacity duration-[2000ms] ease-in-out ${fading ? "opacity-100" : "opacity-0"}` : ""
                }`}
              />
            ),
        )}

        {/* Shades the photo so the text stays readable: vignette, dark foot, warm tint */}
        <div className="hero-shade pointer-events-none absolute inset-0" />

        {/* Bio text — top-left, below nav */}
        <div className="relative z-10 mt-20 px-4 sm:mt-28 sm:px-6 md:mt-32 md:px-10">
          <p className="hero-tagline max-w-[16rem] font-display text-sm italic leading-6 text-ink [text-shadow:0_1px_12px_rgba(0,0,0,0.8)] sm:max-w-xs md:max-w-sm md:text-base md:leading-7">
            {content.hero.tagline}
          </p>
        </div>

        {/* Vertical title (縦書き) on the right, with today's date in the Japanese calendar */}
        <div className="hero-kanji pointer-events-none absolute right-4 top-1/2 z-10 flex -translate-y-1/2 flex-col items-end gap-3 sm:right-6 md:right-10">
          <div className="flex items-start gap-3 md:gap-4">
            <p className="tate hidden font-jp text-[13px] text-ink [text-shadow:0_1px_10px_rgba(0,0,0,0.9)] sm:block" lang="ja" aria-label={`${monthOf(today).reading}, ${season.english.toLowerCase()}`}>
              {japaneseDate}
            </p>
            <BrushVertical
              text={content.hero.verticalKanji}
              className="text-[2.25rem] leading-none text-washi drop-shadow-[0_2px_18px_rgba(0,0,0,0.6)] sm:text-5xl md:text-6xl"
            />
          </div>
          {heroGloss && (
            // Left out on short screens, where it would run into the name
            <p className="max-w-[9rem] text-right text-[13px] leading-5 text-ink [text-shadow:0_1px_8px_rgba(0,0,0,0.95)] [@media(max-height:600px)]:hidden">
              <span lang="ja-Latn" className="block font-reading italic">{heroGloss.reading}</span>
              {heroGloss.meaning}
            </p>
          )}
        </div>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Bottom layer: giant name, then the two ways in */}
        <div className="relative z-10 px-4 pb-8 sm:px-6 sm:pb-10 md:px-10">
          <h1 className="hero-name select-none text-center font-display font-bold uppercase leading-[0.85]">
            <span className="hero-name-line block text-[15vw] sm:text-[13vw] md:text-[10vw]">{content.hero.nameLine1}</span>
            <span className="hero-name-line block text-[15vw] sm:text-[13vw] md:text-[10vw]">{content.hero.nameLine2}</span>
          </h1>
          <div className="hero-actions mt-6 flex flex-wrap items-center justify-center gap-3 sm:mt-7">
            <a href="/#events" onClick={sectionLink("events")} className="btn-paper washi">
              See the events
            </a>
            <Link to="/oshi" className="btn-line min-h-12 bg-sumi/70 px-5 text-[15px]">
              Find your oshi
            </Link>
          </div>
        </div>
      </section>

      {/* ── Featured row ──────────────────────────────────────── */}
      {featuredEvents.length > 0 && <FeaturedRail events={featuredEvents} />}

      {/* ── Today's frame (今日の一枚) ──────────────────────────── */}
      {todaysFrame && (
        <section data-edge="今日の一枚" aria-labelledby="todays-frame-heading" className="px-4 pb-16 pt-4 sm:px-6 sm:pb-24 md:px-10">
          <div className="mx-auto max-w-[1400px]">
          <SectionHeading
            jp="今日の一枚"
            id="todays-frame-heading"
            title="Today’s frame"
            meta={
              <p className="mt-2 max-w-[60ch] text-[15px] leading-6 text-muted">
                One photo from the archive, the same for everyone today. Tomorrow brings another.
              </p>
            }
          />
            {/* The whole photo, with its caption beside it like in a photo book */}
            <Link
              to={`/events/${todaysFrame.event.slug}?photo=${todaysFrame.index + 1}`}
              className="group mt-6 flex flex-col gap-4 sm:mt-8 lg:flex-row lg:items-end lg:gap-10"
            >
              <ResponsiveImg
                src={todaysFrame.photo.src}
                alt={todaysFrame.photo.title}
                width={todaysFrame.photo.width}
                height={todaysFrame.photo.height}
                loading="lazy"
                decoding="async"
                sizes="(min-width: 1024px) 66vw, 100vw"
                className="h-auto max-w-full rounded-[2px] bg-card lg:max-w-[68%]"
                style={{ width: `calc(${photoShape(todaysFrame.photo)} * min(72svh, 42rem))`, aspectRatio: photoShape(todaysFrame.photo) }}
              />
              <div className="min-w-0 lg:pb-1">
                <h3 className="font-display text-3xl font-bold leading-tight text-ink decoration-bloom underline-offset-4 group-hover:underline md:text-4xl">
                  {todaysFrame.photo.title}
                </h3>
                {todaysFrame.photo.story && <p className="mt-2 max-w-[40ch] text-[15px] leading-6 text-ink/85">{todaysFrame.photo.story}</p>}
                <p className="mt-2 text-[15px] leading-6 text-muted">
                  {todaysFrame.event.title}
                  <span className="block">{todaysFrame.event.date}</span>
                </p>
              </div>
            </Link>
            <p className="mt-6 sm:mt-8">
              <Link to="/frames" className="btn-line">
                Every frame <span lang="ja" className="font-jp text-gold">一覧</span>
              </Link>
            </p>
          </div>
        </section>
      )}

      {/* ── Events section ────────────────────────────────────── */}
      <section id="events" data-edge="全巻" aria-labelledby="events-heading" className="px-4 pb-16 pt-8 sm:px-6 sm:pb-28 md:px-10">
        <div className="mx-auto max-w-[1400px]">
            <SectionHeading
              jp="全巻"
              id="events-heading"
              title="Events"
              meta={
                <p className="mt-2 text-[15px] leading-6 text-muted" aria-live="polite">
                  {visibleEvents.length} {visibleEvents.length === 1 ? "event" : "events"}, {visiblePhotos} photos
                </p>
              }
            />

          <div className="mb-7 mt-6 sm:mb-10">
            <GroupFilter
              groups={groups}
              active={group}
              onChange={setGroup}
              count={(g) => countForGroup(events, g)}
              label="Filter events by group"
            />
          </div>

          {/* The bookshelf */}
          <ul className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 md:grid-cols-3 md:gap-x-8 md:gap-y-14 xl:grid-cols-4">
            {visibleEvents.map((event, i) => (
              <li key={event.slug}>
                <EventCard event={event} index={i} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Profile section ─────────────────────────────────── */}
      <section data-edge="自己紹介" aria-labelledby="profile-heading" className="relative overflow-clip border-t border-hairline pt-16 sm:pt-24">
        <div className="px-4 sm:px-6 md:px-10">
          <div className="mx-auto grid max-w-[1400px] gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-16">
            <div>
              <SectionHeading jp="自己紹介" id="profile-heading" title={content.profile.sectionLabel} />
              <p className="mt-6 max-w-[60ch] text-base leading-8 text-ink/85">
                <HighlightedText text={content.profile.bio} highlightClassName="font-medium text-ink" />
              </p>
              <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-[15px] leading-6">
                <dt className="text-muted">Camera</dt>
                <dd>Canon EOS R8</dd>
                <dt className="text-muted">Based in</dt>
                <dd>Indonesia</dd>
                <dt className="text-muted">Shoots</dt>
                <dd>Live events, fan meets, idols</dd>
              </dl>
            </div>
            {/* Two photos from the hero's current event, whole and at one height */}
            <div className="mx-auto flex w-full gap-1.5" style={{ maxWidth: `calc(${profileShape} * min(70svh, 34rem))` }}>
              {profilePhotos.map((p) => (
                <ResponsiveImg
                  key={p.src}
                  src={p.src}
                  alt=""
                  width={p.width}
                  height={p.height}
                  decoding="async"
                  loading="lazy"
                  sizes={`(min-width: 1024px) ${Math.ceil((photoShape(p) / profileShape) * 50)}vw, ${Math.ceil((photoShape(p) / profileShape) * 100)}vw`}
                  className="h-auto min-w-0 rounded-[2px] object-cover"
                  style={{ flex: `${photoShape(p)} 1 0%`, aspectRatio: photoShape(p) }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* The name once more, tone on tone, sliding by as you scroll */}
        <div className="mt-14 overflow-clip sm:mt-20" aria-hidden="true">
          <p className="name-band w-max select-none whitespace-nowrap font-display text-[14vw] font-bold uppercase leading-[0.95] text-faint/70 md:text-[11vw]">
            {`${content.hero.nameLine1}${content.hero.nameLine2} `.repeat(3)}
          </p>
        </div>
      </section>

      {/* ── Contact section ───────────────────────────────────── */}
      <section id="contact" data-edge="連絡" className="relative overflow-x-clip px-4 py-16 sm:px-6 sm:py-24 md:px-10">
        {/* Ambient glow. It's wider than a phone screen, so the section clips it sideways. */}
        <div className="pointer-events-none absolute left-1/2 top-0 h-[30rem] w-[52rem] -translate-x-1/2 bg-[radial-gradient(closest-side,rgb(212_148_90/0.05),transparent)]" />
        <div className="mx-auto max-w-[1400px]">
          <div className="mx-auto max-w-xl text-center">
            <SectionHeading
              jp="連絡"
              center
              title={content.contact.heading}
              meaning={content.contact.label}
            />
            <p className="mx-auto mt-5 max-w-md text-base leading-7 text-ink/85">
              {content.contact.description}
            </p>
            <a
              href={content.contact.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-line group mt-7 min-h-12 px-6 text-base"
            >
              <svg className="h-5 w-5 text-bloom" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
              </svg>
              {content.contact.instagramHandle}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
