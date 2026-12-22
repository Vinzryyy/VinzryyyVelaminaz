import { useMemo } from "react";
import { Link, useSearchParams } from "react-router";
import { getAllEvents, getGroupNames, ALL_GROUPS } from "@/lib/data";
import { dayKey, frameOfTheDay, getAllFrames, hashString, seededRandom, type FrameRef } from "@/lib/frames";
import { useDocumentHead } from "@/lib/useDocumentHead";
import { useGroupFilter } from "@/lib/useGroupFilter";
import { SectionHeading } from "@/components/Tategaki";
import { FrameGrid } from "@/components/FrameGrid";
import { GroupFilter } from "@/components/GroupFilter";
import { ResponsiveImg } from "@/components/ResponsiveImg";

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
 * today's frame on top. Filter by group, or shuffle the whole wall. The
 * address remembers both, so Back returns to the same wall.
 */
export default function FramesPage() {
  const events = getAllEvents();
  const all = useMemo(() => getAllFrames(events), [events]);
  const groups = getGroupNames(events);
  const [group, setGroup] = useGroupFilter(groups);
  const [params, setParams] = useSearchParams();
  const shuffleSeed = Number(params.get("shuffle")) || null;
  const today = useMemo(() => frameOfTheDay(all, dayKey()), [all]);

  const frames = useMemo(() => {
    const picked = group === ALL_GROUPS ? all : all.filter((f) => f.event.group === group);
    return shuffleSeed === null ? picked : shuffled(picked, shuffleSeed);
  }, [all, group, shuffleSeed]);

  const eventCount = new Set(frames.map((f) => f.event.slug)).size;

  const toggleShuffle = () =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (shuffleSeed === null) next.set("shuffle", String(hashString(String(Date.now()))));
        else next.delete("shuffle");
        return next;
      },
      { replace: true },
    );

  useDocumentHead({
    title: "Every frame — VinzryyySaga",
    description: `All ${all.length} photos from every event on one wall: JKT48, KLP48, Quadlips and more.`,
    ogImage: today?.photo.src,
  });

  return (
    <div className="px-4 pb-20 pt-24 sm:px-6 sm:pt-32 md:px-10" data-edge="一覧">
      <div className="mx-auto max-w-[1400px]">
        <SectionHeading
          as="h1"
          jp="一覧"
          title="Every frame"
          meta={
            <p className="mt-2 text-[15px] leading-6 text-muted" aria-live="polite">
              {frames.length} {frames.length === 1 ? "photo" : "photos"} from {eventCount} {eventCount === 1 ? "event" : "events"}
            </p>
          }
        />

        {/* Today's frame */}
        {today && (
          <Link
            to={`/events/${today.event.slug}?photo=${today.index + 1}`}
            className="group mt-6 flex max-w-xl items-center gap-4 rounded-[3px] bg-card p-2.5 pr-5 transition-colors duration-200 hover:bg-hairline sm:mt-8"
          >
            <span className="block h-20 w-20 shrink-0 overflow-hidden rounded-[2px] sm:h-24 sm:w-24">
              <ResponsiveImg src={today.photo.src} alt="" sizes="200px" className="h-full w-full object-cover object-[50%_25%]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm text-sakura/90">
                <span lang="ja" className="font-brush text-gold">今日の一枚</span> Today’s frame
              </span>
              <span className="mt-0.5 block truncate font-display text-lg font-bold text-ink decoration-bloom underline-offset-4 group-hover:underline">{today.photo.title}</span>
              <span className="block truncate text-sm text-muted">{today.event.title}</span>
            </span>
          </Link>
        )}

        <div className="mb-5 mt-6 sm:mt-8">
          <GroupFilter
            groups={groups}
            active={group}
            onChange={setGroup}
            count={(g) => (g === ALL_GROUPS ? all.length : all.filter((f) => f.event.group === g).length)}
            label="Filter photos by group"
          >
            <button type="button" onClick={toggleShuffle} aria-pressed={shuffleSeed !== null} className="btn-line md:ml-auto">
              <svg className="h-4 w-4 text-gold" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
              </svg>
              Shuffle
            </button>
          </GroupFilter>
        </div>

        <FrameGrid frames={frames} />
      </div>
    </div>
  );
}
