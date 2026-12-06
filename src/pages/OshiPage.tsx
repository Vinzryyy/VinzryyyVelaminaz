import { useMemo } from "react";
import { Link, useParams } from "react-router";
import { getAllEvents, toKanji } from "@/lib/data";
import { getMember } from "@/lib/members";
import { useDocumentHead } from "@/lib/useDocumentHead";
import { BrushVertical } from "@/components/Tategaki";
import { glossCaption } from "@/lib/japan";
import { FrameGrid } from "@/components/FrameGrid";
import { ScrollReveal } from "@/components/ScrollReveal";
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
    ogImage: member?.photos[0]?.photo.src,
  });

  if (!member) return <NotFound />;

  return (
    <div className="px-4 pb-20 pt-28 sm:px-6 sm:pt-32 md:px-10" data-edge="推し">
      <div className="mx-auto max-w-[1400px]">
        <ScrollReveal>
          <Link
            to="/oshi"
            className="mb-6 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 font-mono text-xs uppercase tracking-[0.2em] text-ink/80 transition-colors hover:bg-white/10 hover:text-ink"
          >
            <span aria-hidden="true">&larr;</span> All members
          </Link>
          <div className="flex items-start gap-4 sm:gap-6">
            <BrushVertical text="推し" className="shrink-0 text-[2.5rem] leading-none text-gold/80 sm:text-5xl md:text-6xl" />
            <div className="min-w-0 flex-1 pt-1">
              <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-sakura/70">{glossCaption("推し")}</p>
              <h1 className="mt-1 font-display text-4xl font-bold text-ink sm:text-5xl md:text-6xl">{member.name}</h1>
              <p className="mt-3 font-jp text-[13px] tracking-wider text-muted">
                <span className="text-gold/80" lang="ja">{toKanji(member.photos.length)}</span> frames ·{" "}
                <span className="text-gold/80" lang="ja">{toKanji(member.eventCount)}</span> events
                {member.groups.length > 0 && <span className="font-mono text-xs uppercase tracking-[0.15em]"> · {member.groups.join(" · ")}</span>}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {events.map((e) => (
                  <Link
                    key={e.slug}
                    to={`/events/${e.slug}`}
                    className="rounded-full border border-hairline px-3 py-1.5 font-mono text-[11px] text-muted transition-colors hover:border-bloom/40 hover:text-ink"
                  >
                    {e.title} <span className="text-faint">· {e.count}</span>
                  </Link>
                ))}
              </div>
              <div className="mt-5 h-px bg-gradient-to-r from-hairline to-transparent" />
            </div>
          </div>
        </ScrollReveal>

        <div className="mt-10">
          <FrameGrid frames={frames} />
        </div>
      </div>
    </div>
  );
}
