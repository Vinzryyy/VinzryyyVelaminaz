import { Link } from "react-router";
import { ALL_GROUPS, getAllEvents, getGroupNames } from "@/lib/data";
import { getMembers, memberCover } from "@/lib/members";
import { useDocumentHead } from "@/lib/useDocumentHead";
import { useGroupFilter } from "@/lib/useGroupFilter";
import { GroupFilter } from "@/components/GroupFilter";
import { SectionHeading } from "@/components/Tategaki";
import { ResponsiveImg } from "@/components/ResponsiveImg";
import { coverScale } from "@/lib/justified";

/**
 * 推し: everyone who appears in the photos, most photographed first. Each
 * member is a print with a white edge, like the photo cards fans collect
 * (生写真), and opens that member's own page with every photo of them. The
 * group filter keeps the members photographed at that group's events, so a
 * member who also performs in a unit (Feni in Quadlips) shows under both.
 */
export default function OshiIndexPage() {
  const events = getAllEvents();
  const members = getMembers(events);
  const groups = getGroupNames(events).filter((g) => g === ALL_GROUPS || members.some((m) => m.groups.includes(g)));
  const [group, setGroup] = useGroupFilter(groups);
  const inGroup = (g: string) => (g === ALL_GROUPS ? members : members.filter((m) => m.groups.includes(g)));

  useDocumentHead({
    title: "Oshi — VinzryyySaga",
    description: `Find your oshi: ${members.length} members, every photo of each one on their own page.`,
    ogImage: members[0] ? memberCover(members[0]).photo.src : undefined,
  });

  return (
    <div className="px-4 pb-20 pt-24 sm:px-6 sm:pt-32 md:px-10" data-edge="推し">
      <div className="mx-auto max-w-[1400px]">
        <SectionHeading
          as="h1"
          jp="推し"
          title="Find your oshi"
          meta={
            <p className="mt-2 max-w-[60ch] text-[15px] leading-6 text-muted">
              {members.length} members. Every photo of each one, from every event, on their own page.
            </p>
          }
        />

        <div className="mt-6 sm:mt-8">
          <GroupFilter groups={groups} active={group} onChange={setGroup} count={(g) => inGroup(g).length} label="Filter members by group" />
        </div>

        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:grid-cols-5">
          {inGroup(group).map((m, i) => {
            const cover = memberCover(m);
            const wide = coverScale(cover.photo, 4 / 5);
            return (
              <li key={m.slug}>
                <Link
                  to={`/oshi/${m.slug}`}
                  className="group block rounded-[3px] bg-washi p-1.5 text-[#2a2420] shadow-[0_10px_24px_-10px_rgb(0_0_0/0.9)] transition-transform duration-300 ease-out hover:-translate-y-1.5 sm:p-2"
                >
                  <span className="block aspect-[4/5] overflow-hidden bg-card">
                    <ResponsiveImg
                      src={cover.photo.src}
                      alt=""
                      loading={i < 10 ? "eager" : "lazy"}
                      decoding="async"
                      sizes={`(min-width: 1480px) ${Math.round(wide * 260)}px, (min-width: 1280px) ${Math.round(wide * 18)}vw, (min-width: 1024px) ${Math.round(wide * 23)}vw, (min-width: 640px) ${Math.round(wide * 31)}vw, ${Math.round(wide * 44)}vw`}
                      className="h-full w-full object-cover object-[50%_25%]"
                    />
                  </span>
                  <span className="block px-1 pb-1 pt-2">
                    <span className="block font-display text-lg font-bold leading-tight decoration-shu underline-offset-4 group-hover:underline sm:text-xl">
                      {m.name}
                    </span>
                    <span className="mt-0.5 block text-[13px] leading-5 text-[#5a4632]">
                      {m.photos.length} {m.photos.length === 1 ? "photo" : "photos"}
                    </span>
                    {m.groups.length > 0 && <span className="block truncate text-[13px] leading-5 text-[#5a4632]">{m.groups.join(", ")}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
