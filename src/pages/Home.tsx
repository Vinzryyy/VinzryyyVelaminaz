import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Link, useLocation } from "react-router";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { getAllEvents, ALL_GROUPS, toKanji } from "@/lib/data";
import { largestCopy } from "@/lib/imageVariants";
import { getPageContent } from "@/lib/pageContent";
import { useDocumentHead } from "@/lib/useDocumentHead";
import { EventCard } from "@/components/EventCard";
import { FeaturedRail } from "@/components/FeaturedRail";
import { GroupFilter } from "@/components/GroupFilter";
import { HighlightedText } from "@/components/HighlightedText";
import { ResponsiveImg } from "@/components/ResponsiveImg";
import { ScrollReveal } from "@/components/ScrollReveal";
import { BrushVertical, SectionHeading } from "@/components/Tategaki";
import { currentSeason, gloss, glossCaption, monthOf, reiwaYear, SEASONS } from "@/lib/japan";
import { dayKey, frameOfTheDay, getAllFrames } from "@/lib/frames";

gsap.registerPlugin(ScrollTrigger, useGSAP);

function pickRandom<T>(arr: T[], count: number): T[] {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

type HeroSet = { hero: string; left: string; right: string };

/**
 * The first hero is picked once per page load. React can render Home more
 * than once before showing it, and a fresh random pick each time starts
 * downloading another full-size photo that's never shown.
 */
let firstHeroSet: HeroSet | undefined;

/**
 * Crossfade hook: keeps current + next image layered.
 * Fades next in over `duration` ms, then promotes it to current.
 * Every rotation downloads a full-size photo, so it only rotates while the
 * hero is on screen, and only fades once the new photo has arrived.
 */
function useCrossfade(
  eventPhotos: string[][],
  interval: number,
  duration: number,
  heroRef: RefObject<HTMLElement | null>,
) {
  // Pick 3 photos from the SAME event, cycling through events
  const pick = useCallback((): HeroSet => {
    const event = eventPhotos[Math.floor(Math.random() * eventPhotos.length)];
    const p = pickRandom(event, 3);
    return { hero: p[0], left: p[1] ?? p[0], right: p[2] ?? p[0] };
  }, [eventPhotos]);

  const [current, setCurrent] = useState<HeroSet>(() => (firstHeroSet ??= pick()));
  const [next, setNext] = useState<HeroSet | null>(null);
  const [fading, setFading] = useState(false);
  const timeoutRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    let heroVisible = true;
    let cancelled = false;
    const observer = new IntersectionObserver(([entry]) => {
      heroVisible = entry.isIntersecting;
    });
    if (heroRef.current) observer.observe(heroRef.current);

    const id = setInterval(() => {
      if (!heroVisible || document.hidden) return;
      const incoming = pick();
      const img = new Image();
      img.src = largestCopy(incoming.hero);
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
  }, [pick, interval, duration, heroRef]);

  return { current, next, fading };
}

export default function Home() {
  const location = useLocation();
  const events = getAllEvents();

  const eventPhotos = useMemo(
    () => events
      .map((e) => e.photos.map((p) => p.src).filter((s): s is string => !!s))
      .filter((photos) => photos.length >= 3),
    [events]
  );

  const heroRef = useRef<HTMLElement>(null);
  const { current, next, fading } = useCrossfade(eventPhotos, 25_000, 2000, heroRef);
  const content = useMemo(() => getPageContent(), []);

  const [activeGroup, setActiveGroup] = useState<string>(ALL_GROUPS);
  const [filterTransition, setFilterTransition] = useState(false);
  const visibleEvents = useMemo(
    () => (activeGroup === ALL_GROUPS ? events : events.filter((e) => e.group === activeGroup)),
    [events, activeGroup]
  );
  const featuredEvents = useMemo(() => events.filter((e) => e.featured), [events]);

  const handleGroupChange = useCallback((group: string) => {
    if (group === activeGroup) return;
    setFilterTransition(true);
    setTimeout(() => {
      setActiveGroup(group);
      setFilterTransition(false);
    }, 200);
  }, [activeGroup]);

  useDocumentHead({
    title: "VinzryyySaga — Event Photography",
    description: "Idol stage shows, fan meets and behind-the-scenes moments from JKT48, KLP48 and Quadlips — photographed by a fan with a camera.",
    ogImage: "/og-cover.jpg",
  });

  const totalFrames = visibleEvents.reduce((n, e) => n + e.photos.length, 0);

  // Today in the Japanese calendar, for the hero: 令和八年 師走 · 冬
  const today = useMemo(() => new Date(), []);
  const season = SEASONS[currentSeason()];
  const japaneseDate = `${reiwaYear(today.getFullYear())} ${monthOf(today).kanji} · ${season.kanji}`;
  const heroGloss = gloss(content.hero.verticalKanji);

  // Today's frame (今日の一枚): one photo from the archive, the same for everyone today
  const todaysFrame = useMemo(() => frameOfTheDay(getAllFrames(events), dayKey(today)), [events, today]);

  // Handle deferred scroll from Nav links on other pages
  useEffect(() => {
    const id = (location.state as { scrollTo?: string } | null)?.scrollTo;
    if (id) {
      // Small delay so the DOM is painted before scrolling
      requestAnimationFrame(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      });
      // Clear the state so back-navigation doesn't re-scroll
      window.history.replaceState({}, "");
    }
  }, [location.state]);

  /* ── GSAP refs ──────────────────────────────────────────────── */
  const marqueeRef = useRef<HTMLDivElement>(null);
  const cardGridRef = useRef<HTMLDivElement>(null);

  const prefersReducedMotion = useMemo(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );

  /* ── Hero parallax (GSAP ScrollTrigger scrub) ──────────────── */
  useGSAP(
    () => {
      if (prefersReducedMotion) return;

      // Parallax: shift hero bg images on scroll
      const bgImages = gsap.utils.toArray<HTMLElement>(".hero-bg", heroRef.current!);
      if (bgImages.length > 0) {
        gsap.to(bgImages, {
          y: "-20%",
          ease: "none",
          scrollTrigger: {
            trigger: heroRef.current!,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
      }

      // Ken Burns replacement: randomised scale/position per image
      bgImages.forEach((img) => {
        const randomX = gsap.utils.random(-3, 3);
        const randomY = gsap.utils.random(-2, 2);
        const randomScale = gsap.utils.random(1.0, 1.08);

        gsap.to(img, {
          scale: randomScale,
          x: `${randomX}%`,
          y: `${randomY}%`,
          duration: 28,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        });
      });

      // Hero entrance timeline
      const tl = gsap.timeline({ defaults: { ease: "back.out(1.7)" } });

      tl.from(".hero-tagline", {
        autoAlpha: 0,
        y: 30,
        duration: 0.7,
      })
        .from(
          ".hero-name-line",
          {
            autoAlpha: 0,
            scale: 0.85,
            clipPath: "inset(0 100% 0 0)",
            duration: 0.8,
            stagger: 0.12,
            ease: "power3.out",
          },
          "-=0.35",
        )
        .from(
          ".hero-kanji",
          {
            autoAlpha: 0,
            x: 20,
            duration: 0.6,
          },
          "-=0.4",
        )
        .from(
          ".hero-scroll-indicator",
          {
            autoAlpha: 0,
            y: -10,
            duration: 0.5,
            ease: "power2.out",
          },
          "-=0.2",
        );

      // Scroll indicator pulse (replaces CSS bounce)
      gsap.to(".hero-scroll-indicator", {
        y: 8,
        autoAlpha: 0.6,
        duration: 1,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true,
      });
    },
    { scope: heroRef },
  );

  /* ── Marquee (GSAP horizontal loop) ────────────────────────── */
  useGSAP(
    () => {
      if (prefersReducedMotion) return;
      const track = marqueeRef.current;
      if (!track) return;

      // The track contains two duplicate <p> elements so the content
      // appears seamless. We translate the whole track by -50% and repeat.
      const anim = gsap.to(track, {
        x: "-50%",
        duration: 40,
        ease: "none",
        repeat: -1,
      });

      const pause = () => anim.pause();
      const play = () => anim.play();

      track.addEventListener("mouseenter", pause);
      track.addEventListener("mouseleave", play);

      return () => {
        track.removeEventListener("mouseenter", pause);
        track.removeEventListener("mouseleave", play);
      };
    },
    { scope: marqueeRef },
  );

  /* ── Card entrance stagger (GSAP ScrollTrigger.batch) ──────── */
  useGSAP(
    () => {
      if (prefersReducedMotion) return;
      if (!cardGridRef.current) return;

      const cards = gsap.utils.toArray<HTMLElement>(".gsap-card", cardGridRef.current);
      if (cards.length === 0) return;

      // Set initial state
      gsap.set(cards, { autoAlpha: 0, y: 30, scale: 0.97 });

      ScrollTrigger.batch(cards, {
        onEnter: (batch) => {
          gsap.to(batch, {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: 0.55,
            ease: "back.out(1.4)",
            stagger: 0.06,
          });
        },
        start: "top 90%",
      });
    },
    { scope: cardGridRef, dependencies: [activeGroup, visibleEvents] },
  );

  return (
    <>
      {/* ── Hero ──────────────────────────────────────────────── */}
      <section ref={heroRef} data-edge="" className="relative flex h-[100svh] min-h-[480px] flex-col overflow-hidden sm:min-h-[600px]">
        {/* Hero background — smooth crossfade + GSAP Ken Burns + parallax */}
        <img
          key={`bg-cur-${current.hero}`}
          src={largestCopy(current.hero)}
          alt=""
          aria-hidden="true"
          width={1920}
          height={1080}
          decoding="async"
          fetchPriority="high"
          className="hero-bg pointer-events-none absolute inset-0 h-[120%] w-full object-cover"
        />
        {next && (
          <img
            key={`bg-nxt-${next.hero}`}
            src={largestCopy(next.hero)}
            alt=""
            aria-hidden="true"
            width={1920}
            height={1080}
            decoding="async"
            className={`hero-bg pointer-events-none absolute inset-0 h-[120%] w-full object-cover transition-opacity duration-[2000ms] ease-in-out ${fading ? "opacity-100" : "opacity-0"}`}
          />
        )}

        {/* Layered overlays — vignette + gradient with warm tint */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141210]/90 via-black/30 to-black/20" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(20,18,16,0.5)_100%)]" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#d4945a]/[0.04] via-transparent to-transparent" />

        {/* Bio text — top-left, below nav */}
        <div className="relative z-10 mt-20 px-4 sm:mt-28 sm:px-6 md:mt-32 md:px-10">
          <p className="hero-tagline max-w-[240px] font-display text-xs italic leading-5 text-ink/70 sm:max-w-[280px] sm:text-sm sm:leading-6 md:max-w-sm md:text-base md:leading-7">
            {content.hero.tagline}
          </p>
        </div>

        {/* Vertical title (縦書き) on the right, with today's date in the Japanese calendar */}
        <div className="hero-kanji pointer-events-none absolute right-4 top-1/2 z-10 flex -translate-y-1/2 flex-col items-end gap-3 sm:right-6 md:right-10">
          <div className="flex items-start gap-3 md:gap-4">
            <p className="tate hidden font-jp text-[11px] tracking-[0.35em] text-ink/55 sm:block md:text-xs" lang="ja" aria-label={`${monthOf(today).reading}, ${season.english.toLowerCase()}`}>
              {japaneseDate}
            </p>
            <BrushVertical
              text={content.hero.verticalKanji}
              className="text-[2.25rem] leading-none text-washi/85 drop-shadow-[0_2px_18px_rgba(0,0,0,0.6)] sm:text-5xl md:text-6xl"
            />
          </div>
          {heroGloss && (
            <p className="max-w-[9rem] text-right font-mono text-[10px] uppercase leading-4 tracking-[0.2em] text-ink/55">
              {heroGloss.reading}
              <span className="block normal-case tracking-[0.05em] text-ink/45">{heroGloss.meaning}</span>
            </p>
          )}
        </div>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Bottom layer: giant name + floating thumbnails */}
        <div className="relative z-10 px-4 pb-14 sm:px-6 sm:pb-16 md:px-10 md:pb-14">
          {/* Giant name text — outlined */}
          <h1 className="hero-name select-none text-center font-display font-bold uppercase leading-[0.85]">
            <span className="hero-name-line block text-[15vw] sm:text-[13vw] md:text-[10vw]">{content.hero.nameLine1}</span>
            <span className="hero-name-line block text-[15vw] sm:text-[13vw] md:text-[10vw]">{content.hero.nameLine2}</span>
          </h1>
        </div>

        {/* Scroll indicator */}
        <div className="absolute inset-x-0 bottom-4 z-10 flex justify-center">
          <div className="hero-scroll-indicator flex flex-col items-center gap-1">
            <span className="text-[11px] uppercase tracking-[0.3em] text-ink/40">Scroll</span>
            <svg className="h-4 w-4 text-ink/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
      </section>

      {/* ── Profile section ─────────────────────────────────── */}
      <section data-edge="自己紹介" className="relative overflow-hidden bg-sumi">
        {/* Subtle noise texture overlay */}
        <div className="pointer-events-none absolute inset-0 opacity-[0.12] mix-blend-overlay" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />
        {/* Ambient glows */}
        <div className="pointer-events-none absolute -right-40 top-20 h-[30rem] w-[30rem] rounded-full bg-bloom/[0.06] blur-[180px]" />
        <div className="pointer-events-none absolute -left-32 bottom-40 h-[20rem] w-[20rem] rounded-full bg-sakura/[0.03] blur-[160px]" />

        {/* Top: full-width photo band with 3 images */}
        <div className="relative">
          <ScrollReveal>
            <div className="flex h-[280px] gap-1 overflow-hidden sm:h-[340px] md:h-[420px]">
              <div className="relative flex-[2] overflow-hidden">
                {/* Same file as the hero above, so it's already downloaded */}
                <img
                  src={largestCopy(current.hero)}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-cover"
                  decoding="async"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-sumi via-transparent to-transparent" />
              </div>
              {/* Side photos: hidden on phones, where lazy loading means they're never downloaded.
                  The band is 340/420px tall, so a landscape photo is drawn ~510/630px wide. */}
              <div className="relative hidden flex-1 overflow-hidden sm:block">
                <ResponsiveImg
                  src={current.left}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-cover"
                  decoding="async"
                  loading="lazy"
                  sizes="(min-width: 768px) 640px, 510px"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-sumi via-transparent to-transparent" />
              </div>
              <div className="relative hidden flex-1 overflow-hidden md:block">
                <ResponsiveImg
                  src={current.right}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-cover"
                  decoding="async"
                  loading="lazy"
                  sizes="640px"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-sumi via-transparent to-transparent" />
              </div>
            </div>
          </ScrollReveal>
        </div>

        {/* Bottom: text content overlapping the photo band */}
        <div className="relative -mt-16 px-4 pb-16 sm:-mt-20 sm:px-6 sm:pb-24 md:-mt-24 md:px-10 md:pb-36">
          <div className="mx-auto max-w-[1400px]">
            {/* Section label */}
            <ScrollReveal>
              <SectionHeading jp="自己紹介" title={content.profile.sectionLabel} className="mb-8 sm:mb-12 md:mb-16" />
            </ScrollReveal>

            {/* Two-column: bio left, stats/quote right */}
            <div className="grid gap-10 md:grid-cols-[1fr_1px_320px] md:gap-12">
              {/* Bio */}
              <ScrollReveal>
                <div className="space-y-5">
                  <p className="max-w-[60ch] text-[15px] leading-[1.85] text-ink/75 md:text-base md:leading-8" style={{ hyphens: "auto" }}>
                    <HighlightedText text={content.profile.bio} highlightClassName="font-medium text-ink" />
                  </p>
                </div>
              </ScrollReveal>

              {/* Vertical divider — desktop only */}
              <div className="hidden bg-gradient-to-b from-transparent via-hairline to-transparent md:block" />

              {/* Gear + location */}
              <ScrollReveal>
                <div className="flex flex-col gap-6">
                  {/* Gear */}
                  <div className="flex items-center gap-3">
                    <svg className="h-5 w-5 text-bloom" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
                    </svg>
                    <span className="font-mono text-sm text-ink/70">Canon EOS R8</span>
                  </div>

                  {/* Location */}
                  <div className="flex items-center gap-3">
                    <svg className="h-5 w-5 text-bloom" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 0115 0z" />
                    </svg>
                    <span className="font-mono text-sm text-ink/70">Indonesia</span>
                  </div>

                  {/* Focus */}
                  <div className="flex items-center gap-3">
                    <svg className="h-5 w-5 text-bloom" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 9l10.5-3m0 6.553v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 11-.99-3.467l2.31-.66a2.25 2.25 0 001.632-2.163zm0 0V2.25L9 5.25v10.303m0 0v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 01-.99-3.467l2.31-.66A2.25 2.25 0 009 15.553z" />
                    </svg>
                    <span className="font-mono text-sm text-ink/70">Live events &middot; Fan meets &middot; Idol</span>
                  </div>
                </div>
              </ScrollReveal>
            </div>
          </div>
        </div>

        {/* Giant name marquee */}
        <div className="h-[14vw] overflow-hidden sm:h-[12vw] md:h-[10vw]">
          <div ref={marqueeRef} className="marquee-track flex w-max">
            <p className="hero-name-solid select-none whitespace-nowrap font-display font-bold uppercase leading-[0.85] text-[14vw] md:text-[11vw]" aria-hidden="true">
              VinzryyySaga&nbsp;&nbsp;&middot;&nbsp;&nbsp;VinzryyySaga&nbsp;&nbsp;&middot;&nbsp;&nbsp;
            </p>
            <p className="hero-name-solid select-none whitespace-nowrap font-display font-bold uppercase leading-[0.85] text-[14vw] md:text-[11vw]" aria-hidden="true">
              VinzryyySaga&nbsp;&nbsp;&middot;&nbsp;&nbsp;VinzryyySaga&nbsp;&nbsp;&middot;&nbsp;&nbsp;
            </p>
          </div>
        </div>
      </section>

      {/* ── Featured row ──────────────────────────────────────── */}
      {featuredEvents.length > 0 && <FeaturedRail events={featuredEvents} />}

      {/* ── Today's frame (今日の一枚) ──────────────────────────── */}
      {todaysFrame && (
        <section data-edge="今日の一枚" aria-labelledby="todays-frame-heading" className="relative px-4 pb-16 pt-4 sm:px-6 sm:pb-24 md:px-10">
          <div className="mx-auto max-w-[1400px]">
            <ScrollReveal>
              <SectionHeading
                jp="今日の一枚"
                id="todays-frame-heading"
                title="Today’s frame"
                meta={
                  <p className="mt-2 text-[13px] tracking-wide text-muted">
                    One photo from the archive, the same for everyone today. Tomorrow brings another.
                  </p>
                }
              />
            </ScrollReveal>
            <ScrollReveal>
              <Link
                to={`/events/${todaysFrame.event.slug}?photo=${todaysFrame.index + 1}`}
                className="group mt-8 grid overflow-hidden rounded-2xl border border-hairline/70 bg-card/40 transition-colors duration-500 hover:border-bloom/30 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]"
              >
                <div className="relative aspect-[4/3] overflow-hidden md:aspect-auto md:h-[min(62svh,600px)]">
                  {/* Blurred copy behind, so portrait and landscape photos both show whole */}
                  <ResponsiveImg
                    src={todaysFrame.photo.src}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    sizes="200px"
                    className="absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-2xl"
                  />
                  <ResponsiveImg
                    src={todaysFrame.photo.src}
                    alt={todaysFrame.photo.title}
                    width={todaysFrame.photo.width}
                    height={todaysFrame.photo.height}
                    loading="lazy"
                    decoding="async"
                    sizes="(min-width: 768px) 60vw, 100vw"
                    className="relative h-full w-full object-contain transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                  />
                </div>
                <div className="flex flex-col justify-end gap-3 p-6 sm:p-8 md:p-10">
                  <p className="font-mono text-xs tracking-[0.04em] text-sakura/80">
                    {todaysFrame.event.location} &middot; {todaysFrame.event.date}
                  </p>
                  <h3 className="font-display text-2xl font-bold leading-tight text-ink md:text-3xl">{todaysFrame.photo.title}</h3>
                  <p className="text-sm text-muted">{todaysFrame.event.title}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
                    <span className="font-mono text-xs tracking-wider text-bloom transition-transform duration-300 group-hover:translate-x-1">
                      Open in the event &rarr;
                    </span>
                  </div>
                </div>
              </Link>
            </ScrollReveal>
            <p className="mt-4 text-right">
              <Link to="/frames" className="font-mono text-xs uppercase tracking-[0.2em] text-muted transition-colors hover:text-ink">
                Every frame <span lang="ja" className="font-jp normal-case text-gold/60">一覧</span> &rarr;
              </Link>
            </p>
          </div>
        </section>
      )}

      {/* ── Events section ────────────────────────────────────── */}
      <section id="events" data-edge="全巻" className="relative px-4 pb-16 pt-8 sm:px-6 sm:pb-24 md:px-10">
        {/* Sakura ambient glow */}
        <div className="pointer-events-none absolute right-0 top-1/3 h-[25rem] w-[25rem] rounded-full bg-bloom/[0.03] blur-[200px]" />
        <div className="mx-auto max-w-[1400px]">
          <ScrollReveal>
            <SectionHeading
              jp="全巻"
              title="Events"
              className="mb-6"
              meta={
                <p className="mt-2 font-jp text-[13px] tracking-wider text-muted" lang="ja" aria-live="polite">
                  <span className="text-gold/80">{toKanji(visibleEvents.length)}</span>
                  <span className="text-muted"> events · </span>
                  <span className="text-gold/80">{toKanji(totalFrames)}</span>
                  <span className="text-muted"> frames</span>
                </p>
              }
            />
          </ScrollReveal>

          <ScrollReveal>
            <div className="mb-10">
              <GroupFilter events={events} active={activeGroup} onChange={handleGroupChange} />
            </div>
          </ScrollReveal>

          {/* 3-column masonry grid, last row centered */}
          {(() => {
            const tail = visibleEvents.length % 3;
            const full = visibleEvents.slice(0, visibleEvents.length - tail);
            const remainder = visibleEvents.slice(visibleEvents.length - tail);
            return (
              <div
                ref={cardGridRef}
                key={activeGroup}
                className={`space-y-4 sm:space-y-5 transition-opacity duration-200 ${filterTransition ? "opacity-0 translate-y-2" : "opacity-100 translate-y-0"}`}
                style={{ transition: "opacity 0.2s ease, transform 0.2s ease" }}
              >
                {full.length > 0 && (
                  <div className="grid gap-4 sm:gap-5 md:grid-cols-3">
                    {full.map((event, i) => (
                      <div key={event.slug} className="gsap-card">
                        <EventCard event={event} index={i} />
                      </div>
                    ))}
                  </div>
                )}
                {tail > 0 && (
                  <div className="flex justify-center gap-4 sm:gap-5">
                    {remainder.map((event, i) => (
                      <div key={event.slug} className="gsap-card w-full md:w-[calc(33.333%-0.875rem)]">
                        <EventCard event={event} index={full.length + i} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          {visibleEvents.length === 0 && (
            <p className="py-16 text-center font-mono text-sm text-faint">
              No events in this group yet.
            </p>
          )}
        </div>
      </section>

      {/* ── Contact section ───────────────────────────────────── */}
      <section id="contact" data-edge="連絡" className="relative overflow-x-clip border-t border-hairline px-4 py-16 sm:px-6 sm:py-24 md:px-10 md:py-32">
        {/* Sakura ambient glow. It's wider than a phone screen, so the section clips it sideways. */}
        <div className="pointer-events-none absolute left-1/2 top-0 h-[20rem] w-[30rem] -translate-x-1/2 rounded-full bg-bloom/[0.05] blur-[160px]" />
        <div className="mx-auto max-w-[1400px]">
          <ScrollReveal>
            <div className="mx-auto max-w-xl text-center">
              <SectionHeading
                jp="連絡"
                center
                title={<span className="text-3xl sm:text-4xl">{content.contact.heading}</span>}
                caption={`${glossCaption("連絡")?.split(" · ")[0] ?? "renraku"} · ${content.contact.label}`}
              />
              <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-muted sm:text-base">
                {content.contact.description}
              </p>
              <a
                href={content.contact.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group mt-8 inline-flex items-center gap-3 rounded-full border border-bloom/40 bg-bloom/[0.06] px-6 py-3 font-mono text-sm text-ink transition-all duration-300 hover:border-bloom/70 hover:bg-bloom/10 active:scale-95"
              >
                <svg className="h-5 w-5 text-bloom/80 transition-colors duration-300 group-hover:text-bloom" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
                {content.contact.instagramHandle}
              </a>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </>
  );
}
