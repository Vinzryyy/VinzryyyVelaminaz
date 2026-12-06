import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { getAllEvents } from "@/lib/data";
import { dayKey, getAllFrames } from "@/lib/frames";
import { BOX_LABEL, DAY_MARK, LUCKY_OSHI, RANKS, drawFortune, hasDrawnToday, markDrawn, visitorSeed, type Fortune } from "@/lib/omikuji";
import { monthOf, reiwaYear, toTraditionalKanji } from "@/lib/japan";
import { useDocumentHead } from "@/lib/useDocumentHead";
import { SectionHeading } from "@/components/Tategaki";
import { Hanko } from "@/components/Hanko";
import { ResponsiveImg } from "@/components/ResponsiveImg";

type Phase = "box" | "shaking" | "stick" | "slip";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The hexagonal wooden box a shrine keeps its numbered sticks in. */
function OmikujiBox({ shaking, stick }: { shaking: boolean; stick?: string }) {
  return (
    <div className="relative mx-auto h-72 w-40 sm:h-80 sm:w-44">
      {/* The stick, rising out of the hole once shaken loose */}
      <div
        className={`absolute left-1/2 top-2 w-4 -translate-x-1/2 rounded-sm bg-gradient-to-r from-[#d9c08f] via-[#ead7ad] to-[#cdb07a] shadow transition-transform duration-700 ease-out ${
          stick ? "-translate-y-28" : "translate-y-6"
        }`}
        style={{ height: "9rem" }}
        aria-hidden="true"
      >
        {stick && (
          <span lang="ja" className="tate-brush absolute inset-x-0 top-2 mx-auto block font-brush text-[11px] leading-none text-[#2a2420]">
            {stick}
          </span>
        )}
      </div>
      {/* Box: front face between two darker side faces, a hexagonal top */}
      <svg
        viewBox="0 0 160 300"
        className="absolute inset-0 h-full w-full drop-shadow-[0_18px_30px_rgba(0,0,0,0.5)]"
        style={shaking ? { animation: "omikuji-shake 0.18s ease-in-out infinite alternate" } : undefined}
        aria-hidden="true"
      >
        <polygon points="20,40 40,20 120,20 140,40 120,60 40,60" fill="#6f4426" />
        <ellipse cx="80" cy="40" rx="9" ry="5" fill="#1d120a" />
        <polygon points="20,40 40,60 40,290 20,270" fill="#5a3519" />
        <polygon points="140,40 120,60 120,290 140,270" fill="#5a3519" />
        <rect x="40" y="60" width="80" height="230" fill="#8b5a33" />
        <rect x="40" y="60" width="80" height="230" fill="url(#grain)" opacity="0.35" />
        <rect x="52" y="88" width="56" height="168" rx="3" fill="#efe6d3" />
        <defs>
          <pattern id="grain" width="6" height="40" patternUnits="userSpaceOnUse">
            <path d="M0 0 Q3 20 0 40 M4 0 Q7 20 4 40" stroke="#3b2210" strokeWidth="0.6" fill="none" />
          </pattern>
        </defs>
      </svg>
      {/* 御神籤 down the paper label on the front */}
      <span
        lang="ja"
        aria-hidden="true"
        className="tate-brush absolute left-1/2 top-[33%] -translate-x-1/2 font-brush text-3xl text-[#2a2420] sm:text-[2.1rem]"
        style={shaking ? { animation: "omikuji-shake 0.18s ease-in-out infinite alternate" } : undefined}
      >
        {BOX_LABEL}
      </span>
    </div>
  );
}

function Slip({ fortune }: { fortune: Fortune }) {
  const rank = RANKS[fortune.rank];
  const [y, m, d] = fortune.day.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const frame = fortune.frame;

  return (
    <article
      className="washi relative mx-auto max-w-4xl rounded-sm p-5 shadow-[0_30px_80px_rgba(0,0,0,0.55)] sm:p-8 md:p-10"
      style={reducedMotion() ? undefined : { animation: "slip-unfold 0.7s cubic-bezier(0.2, 0.8, 0.2, 1) both" }}
      aria-labelledby="slip-rank"
    >
      <header className="flex items-start justify-between gap-4 border-b border-[#2a2420]/20 pb-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#7a5c3e]">
            <span lang="ja" className="font-brush text-sm normal-case tracking-normal">{fortune.numberKanji}</span> · Slip no. {fortune.number}
          </p>
          <h2 id="slip-rank" className="mt-1">
            <span lang="ja" className="block font-brush text-7xl leading-none text-shu sm:text-8xl">{rank.kanji}</span>
            <span className="mt-2 block font-mono text-xs uppercase tracking-[0.2em] text-[#5a4632]">
              {rank.reading} · {rank.english}
            </span>
          </h2>
        </div>
        <Hanko className="h-20 -rotate-6 sm:h-24" title="Seal of VinzryyySaga" />
      </header>

      <div className="grid gap-6 pt-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:gap-8">
        {frame?.photo.src && (
          <figure>
            <Link to={`/events/${frame.event.slug}?photo=${frame.index + 1}`} className="group block overflow-hidden rounded-sm border border-[#2a2420]/25 bg-[#1e1b17]">
              <ResponsiveImg
                src={frame.photo.src}
                alt={frame.photo.title}
                width={frame.photo.width}
                height={frame.photo.height}
                decoding="async"
                sizes="(min-width: 768px) 420px, 90vw"
                className="max-h-[26rem] w-full object-contain transition-transform duration-500 group-hover:scale-[1.02]"
              />
            </Link>
            <figcaption className="mt-2 font-mono text-[11px] text-[#5a4632]">
              {frame.photo.title} · {frame.event.title}
            </figcaption>
          </figure>
        )}

        <div>
          <dl className="divide-y divide-[#2a2420]/15">
            {fortune.lines.map(({ topic, text }) => (
              <div key={topic.kanji} className="flex items-baseline gap-4 py-3">
                <dt className="w-24 shrink-0">
                  <span lang="ja" className="block font-brush text-2xl leading-none text-[#2a2420]">{topic.kanji}</span>
                  <span className="mt-1 block font-mono text-[10px] uppercase tracking-[0.15em] text-[#7a5c3e]">{topic.english}</span>
                </dt>
                <dd className="font-display text-base leading-snug text-[#2a2420] sm:text-lg">{text}</dd>
              </div>
            ))}
          </dl>

          {fortune.oshi && (
            <p className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-sm border border-shu/30 bg-shu/[0.06] px-4 py-3">
              <span lang="ja" className="font-brush text-xl text-shu">{LUCKY_OSHI}</span>
              <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-[#7a5c3e]">Today’s lucky oshi</span>
              <Link to={`/oshi/${fortune.oshi.slug}`} className="font-display text-xl font-bold text-[#2a2420] underline decoration-shu/40 underline-offset-4 hover:decoration-shu">
                {fortune.oshi.name} &rarr;
              </Link>

            </p>
          )}
        </div>
      </div>

      <footer className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#2a2420]/20 pt-4 font-mono text-[11px] text-[#7a5c3e]">
        <span>
          <span lang="ja" className="font-brush text-sm text-[#2a2420]">
            {reiwaYear(date.getFullYear())} {monthOf(date).kanji} {toTraditionalKanji(date.getDate())}{DAY_MARK}
          </span>{" "}
          · one slip a day. A new one tomorrow.
        </span>
      </footer>
    </article>
  );
}

/**
 * おみくじ: draw one fortune slip a day. The box shakes, a numbered stick
 * comes out, and the slip shows the fortune, a photo and today's lucky oshi.
 * Today's slip stays the same on reload and comes back until midnight (WIB).
 */
export default function OmikujiPage() {
  const day = dayKey();
  const fortune = useMemo(() => drawFortune(getAllFrames(getAllEvents()), visitorSeed(), day), [day]);
  const [phase, setPhase] = useState<Phase>(() => (hasDrawnToday(day) ? "slip" : "box"));
  const [shared, setShared] = useState<string | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((t) => window.clearTimeout(t));
  }, []);

  useDocumentHead({
    title: "Omikuji — VinzryyySaga",
    description: "Draw today's fortune slip: your luck for wishes, seats and your oshi, with a photo and today's lucky member.",
    ogImage: fortune.frame?.photo.src,
  });

  const draw = () => {
    markDrawn(day);
    if (reducedMotion()) {
      setPhase("slip");
      return;
    }
    setPhase("shaking");
    timers.current.push(window.setTimeout(() => setPhase("stick"), 950));
    timers.current.push(window.setTimeout(() => setPhase("slip"), 2000));
  };

  const share = async () => {
    const rank = RANKS[fortune.rank];
    const text = `My omikuji today: ${rank.kanji} (${rank.reading}, ${rank.english.toLowerCase()})${fortune.oshi ? `. Lucky oshi: ${fortune.oshi.name}` : ""}.`;
    const url = `${window.location.origin}/omikuji`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Omikuji — VinzryyySaga", text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setShared("Copied. Paste it anywhere.");
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) setShared("Couldn't share from this browser.");
    }
  };

  return (
    <div className="px-4 pb-20 pt-28 sm:px-6 sm:pt-32 md:px-10" data-edge="おみくじ">
      <div className="mx-auto max-w-[1400px]">
        <SectionHeading
          as="h1"
          jp="おみくじ"
          title="Today’s fortune"
          meta={
            <p className="mt-2 max-w-xl text-[13px] leading-6 tracking-wide text-muted">
              One slip a day, as at a shrine. Shake the box: the slip tells your luck for wishes, seats and your oshi,
              and comes with a photo and today’s lucky member.
            </p>
          }
        />

        <div className="mt-12">
          {phase === "slip" ? (
            <>
              <Slip fortune={fortune} />
              <div className="mx-auto mt-6 flex max-w-4xl flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={share}
                  className="rounded-full border border-bloom/40 bg-bloom/[0.06] px-5 py-2.5 font-mono text-xs text-ink transition-colors hover:border-bloom/70 hover:bg-bloom/10"
                >
                  Share my fortune
                </button>
                <Link to="/frames" className="rounded-full border border-hairline px-5 py-2.5 font-mono text-xs text-muted transition-colors hover:border-bloom/40 hover:text-ink">
                  See every frame
                </Link>
                {shared && <p className="w-full text-center font-mono text-[11px] text-muted" role="status">{shared}</p>}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center gap-8">
              <OmikujiBox shaking={phase === "shaking"} stick={phase === "stick" ? fortune.numberKanji : undefined} />
              <button
                type="button"
                onClick={draw}
                disabled={phase !== "box"}
                className="rounded-full bg-shu px-8 py-3 font-mono text-sm font-semibold tracking-wider text-washi shadow-[0_8px_30px_rgba(184,57,43,0.35)] transition-transform hover:scale-[1.03] active:scale-95 disabled:opacity-70"
              >
                {phase === "box" ? "Shake the box" : phase === "shaking" ? "Shaking…" : "Here it comes…"}
              </button>
              <p className="font-mono text-[11px] text-muted">One slip a day. It stays the same until midnight (WIB).</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
