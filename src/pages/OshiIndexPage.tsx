import { useState } from "react";
import { Link } from "react-router";
import { ALL_GROUPS, getAllEvents, getGroupNames, toKanji } from "@/lib/data";
import { getMembers, type Member } from "@/lib/members";
import { useDocumentHead } from "@/lib/useDocumentHead";
import { SectionHeading } from "@/components/Tategaki";
import { ResponsiveImg } from "@/components/ResponsiveImg";
import { ScrollReveal } from "@/components/ScrollReveal";

/** A member's card photo: their first portrait shot, else their first photo. */
function coverOf(member: Member) {
  return member.photos.find((p) => (p.photo.height ?? 0) > (p.photo.width ?? 0)) ?? member.photos[0];
}

/**
 * 推し: everyone who appears in the photos, most photographed first. Each
 * card opens that member's own page with every photo of them. The group
 * filter keeps the members photographed at that group's events, so a member
 * who also performs in a unit (Feni in Quadlips) shows under both.
 */
export default function OshiIndexPage() {
  const events = getAllEvents();
  const members = getMembers(events);
  const groups = getGroupNames(events).filter((g) => g === ALL_GROUPS || members.some((m) => m.groups.includes(g)));
  const [group, setGroup] = useState(ALL_GROUPS);
  const shown = group === ALL_GROUPS ? members : members.filter((m) => m.groups.includes(group));

  useDocumentHead({
    title: "Oshi — VinzryyySaga",
    description: `Find your oshi: ${members.length} members, every photo of each one on their own page.`,
    ogImage: members[0] ? coverOf(members[0])?.photo.src : undefined,
  });

  return (
    <div className="px-4 pb-20 pt-28 sm:px-6 sm:pt-32 md:px-10" data-edge="推し">
      <div className="mx-auto max-w-[1400px]">
        <ScrollReveal>
          <SectionHeading
            as="h1"
            jp="推し"
            title="Find your oshi"
            meta={
              <p className="mt-2 text-[13px] tracking-wide text-muted">
                <span className="font-jp text-gold/80" lang="ja">{toKanji(members.length)}</span> members. Every photo of
                each one, from every event, on their own page.
              </p>
            }
          />
        </ScrollReveal>

        {groups.length > 2 && (
          <div className="mt-8 flex flex-wrap items-center gap-2" role="group" aria-label="Filter members by group">
            {groups.map((g) => {
              const active = g === group;
              const count = g === ALL_GROUPS ? members.length : members.filter((m) => m.groups.includes(g)).length;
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
                  {g} <span className={active ? "text-bloom/70" : "text-faint"}>{count}</span>
                </button>
              );
            })}
          </div>
        )}

        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5" aria-live="polite">
          {shown.map((m, i) => {
            const cover = coverOf(m);
            return (
              <li key={m.slug}>
                <Link
                  to={`/oshi/${m.slug}`}
                  className="group relative block aspect-[3/4] overflow-hidden rounded-xl border border-hairline/60 bg-card transition-colors duration-500 hover:border-bloom/30"
                >
                  {cover?.photo.src && (
                    <ResponsiveImg
                      src={cover.photo.src}
                      alt=""
                      loading={i < 10 ? "eager" : "lazy"}
                      decoding="async"
                      sizes="(min-width: 1280px) 20vw, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                      className="absolute inset-0 h-full w-full object-cover object-[50%_25%] transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                    />
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4">
                    <p className="font-display text-xl font-bold leading-tight text-white sm:text-2xl">{m.name}</p>
                    <p className="mt-1 font-mono text-[11px] text-white/70">
                      {m.photos.length} {m.photos.length === 1 ? "frame" : "frames"} · {m.eventCount}{" "}
                      {m.eventCount === 1 ? "event" : "events"}
                    </p>
                    {m.groups.length > 0 && (
                      <p className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-[0.15em] text-sakura/70">
                        {m.groups.join(" · ")}
                      </p>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
