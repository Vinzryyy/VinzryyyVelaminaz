import { useMemo } from "react";
import { Link, useParams } from "react-router";
import { getAllEvents } from "@/lib/data";
import { getMember, memberCover } from "@/lib/members";
import { useDocumentHead } from "@/lib/useDocumentHead";
import { BrushVertical, Reading } from "@/components/Tategaki";
import { FrameGrid } from "@/components/FrameGrid";
import NotFound from "@/pages/NotFound";

/** One member's page (推しメン): every photo of them, from every event. */
export default function OshiPage() {
  const { slug = "" } = useParams<{ slug: string }>();
  const member = getMember(getAllEvents(), slug);
  const frames = useMemo(() => member?.photos ?? [], [member]);
  const events = useMemo(() => {
    const seen = new Map<string, { slug: string; title: string; count: number }>();
    for (const f of frames) {
      const e = seen.get(f.event.slug) ?? { slug: f.event.slug, title: f.event.title, count: 0 };
      e.count += 1;
      seen.set(f.event.slug, e);
    }
    return [...seen.values()];
  }, [frames]);

  useDocumentHead({
    title: member ? `${member.name} — every photo · VinzryyySaga` : "Not Found — VinzryyySaga",
    description: member
      ? `${member.photos.length} ${member.photos.length === 1 ? "photo" : "photos"} of ${member.name} from ${member.eventCount} ${member.eventCount === 1 ? "event" : "events"}${member.groups.length ? ` (${member.groups.join(", ")})` : ""}.`
      : undefined,
    ogImage: member && memberCover(member).photo.src,
  });

  if (!member) return <NotFound />;

  return (
    <div className="px-4 pb-20 pt-24 sm:px-6 sm:pt-32 md:px-10" data-edge="推し">
      <div className="mx-auto max-w-[1400px]">
        <Link to="/oshi" className="btn-line mb-5 pl-3">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          All members
        </Link>
        <div className="flex items-start gap-4 sm:gap-6">
          <BrushVertical text="推し" className="shrink-0 text-[2.5rem] leading-none text-gold sm:text-5xl md:text-6xl" />
          <div className="min-w-0 flex-1">
            <Reading jp="推し" className="block text-sm text-sakura/90" />
            <h1 className="mt-0.5 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl md:text-6xl">{member.name}</h1>
            <p className="mt-1.5 text-[15px] leading-6 text-muted">
              {member.photos.length} {member.photos.length === 1 ? "photo" : "photos"} from {member.eventCount}{" "}
              {member.eventCount === 1 ? "event" : "events"}
              {member.groups.length > 0 && ` with ${member.groups.join(" and ")}`}
            </p>
          </div>
        </div>

        <ul className="swipe-row mt-6" aria-label={`Events with ${member.name}`}>
          {events.map((e) => (
            <li key={e.slug}>
              <Link to={`/events/${e.slug}`} className="btn-line">
                {e.title}
                <span className="tabular-nums text-muted">{e.count}</span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-6 sm:mt-8">
          <FrameGrid frames={frames} />
        </div>
      </div>
    </div>
  );
}
