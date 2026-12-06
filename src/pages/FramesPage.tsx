import { useMemo, useState } from "react";
import { Link } from "react-router";
import { getAllEvents, getGroupNames, ALL_GROUPS, toKanji } from "@/lib/data";
import { dayKey, frameOfTheDay, getAllFrames, hashString, seededRandom, type FrameRef } from "@/lib/frames";
import { useDocumentHead } from "@/lib/useDocumentHead";
import { SectionHeading } from "@/components/Tategaki";
import { FrameGrid } from "@/components/FrameGrid";
import { ResponsiveImg } from "@/components/ResponsiveImg";
import { ScrollReveal } from "@/components/ScrollReveal";

function shuffled(frames: FrameRef[], seed: number): FrameRef[] {
  const random = seededRandom(seed);
  const out = [...frames];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * 一覧: every photo from every event on one wall, newest event first, with
 * today's frame on top. Filter by group, or shuffle the whole wall.
 */
export default function FramesPage() {
  const events = getAllEvents();
  const groups = getGroupNames(events);
  const total = getAllFrames(events).length;
  const [group, setGroup] = useState(ALL_GROUPS);
  const [shuffleSeed, setShuffleSeed] = useState<number | null>(null);
  const today = useMemo(() => frameOfTheDay(getAllFrames(getAllEvents()), dayKey()), []);

  const frames = useMemo(() => {
    const all = getAllFrames(getAllEvents());
    const picked = group === ALL_GROUPS ? all : all.filter((f) => f.event.group === group);
    return shuffleSeed === null ? picked : shuffled(picked, shuffleSeed);
  }, [group, shuffleSeed]);

  const eventCount = new Set(frames.map((f) => f.event.slug)).size;

  useDocumentHead({
    title: "Every frame — VinzryyySaga",
    description: `All ${total} photos from every event on one wall: JKT48, KLP48, Quadlips and more.`,
    ogImage: today?.photo.src,
  });

  return (
    <div className="px-4 pb-20 pt-28 sm:px-6 sm:pt-32 md:px-10" data-edge="一覧">
      <div className="mx-auto max-w-[1400px]">
        <ScrollReveal>
          <SectionHeading
            as="h1"
            jp="一覧"
            title="Every frame"
            meta={
              <p className="mt-2 font-jp text-[13px] tracking-wider text-muted" aria-live="polite">
                <span className="text-gold/80" lang="ja">{toKanji(frames.length)}</span> frames from{" "}
                <span className="text-gold/80" lang="ja">{toKanji(eventCount)}</span> events
              </p>
            }
          />
        </ScrollReveal>

        {/* Today's frame */}
        {today && (
          <ScrollReveal>
            <Link
              to={`/events/${today.event.slug}?photo=${today.index + 1}`}
              className="group mt-8 flex items-center gap-4 rounded-xl border border-hairline/70 bg-card/40 p-3 pr-5 transition-colors hover:border-bloom/30 sm:gap-5"
            >
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg sm:h-24 sm:w-24">
                <ResponsiveImg src={today.photo.src} alt="" sizes="96px" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-sakura/70">
                  <span lang="ja" className="font-brush normal-case tracking-normal text-gold/80">今日の一枚</span> · today’s frame
                </p>
                <p className="mt-1 truncate font-display text-lg font-bold text-ink">{today.photo.title}</p>
                <p className="truncate font-mono text-xs text-muted">{today.event.title}</p>
              </div>
              <span className="hidden font-mono text-xs text-bloom transition-transform group-hover:translate-x-1 sm:block" aria-hidden="true">
                Open &rarr;
              </span>
            </Link>
          </ScrollReveal>
        )}

        {/* Filters */}
        <div className="mt-8 mb-6 flex flex-wrap items-center gap-2" role="group" aria-label="Filter frames by group">
          {groups.map((g) => {
            const active = g === group;
            return (
              <button
                key={g}
                type="button"
                onClick={() => setGroup(g)}
                aria-pressed={active}
                className={`rounded-full border px-4 py-2 font-mono text-xs uppercase tracking-[0.15em] transition-colors duration-300 ${
                  active ? "border-bloom/50 bg-bloom/10 text-bloom" : "border-hairline text-muted hover:border-bloom/30 hover:text-ink"
                }`}
              >
                {g}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setShuffleSeed(shuffleSeed === null ? hashString(String(Date.now())) : null)}
            aria-pressed={shuffleSeed !== null}
            className={`ml-auto rounded-full border px-4 py-2 font-mono text-xs uppercase tracking-[0.15em] transition-colors duration-300 ${
              shuffleSeed !== null ? "border-gold/50 bg-gold/10 text-gold" : "border-hairline text-muted hover:border-gold/30 hover:text-ink"
            }`}
          >
            {shuffleSeed !== null ? "Newest first" : "Shuffle"}
          </button>
        </div>

        {frames.length > 0 ? (
          <FrameGrid frames={frames} />
        ) : (
          <p className="py-16 text-center font-mono text-sm text-faint">No frames in this group yet.</p>
        )}
      </div>
    </div>
  );
}
