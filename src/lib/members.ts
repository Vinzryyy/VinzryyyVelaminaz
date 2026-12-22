// Relative imports only: the build scripts load this file too, and they don't know "@/"
import type { Event, Photo } from "./types";
import { todaysFrames } from "../content/todaysFrames";
import { isFilenameTitle, readableTitle } from "./photoTitle";

/**
 * Member pages (推しメン) are built from photo titles. The site already names
 * photos after who's in them: "Feni", "Feni II", "Feni (3)", "Eli & Feni".
 * A photo joins a member's page when its title (or, failing that, its
 * sequence name) contains that member's name. Photos whose title is still a
 * camera file name join nobody until they're renamed in the admin.
 *
 * A name is one capitalised word with lowercase letters in it. Titles like
 * "Full Squad", "First Flash" or "KLP48 Theatre" are left out on purpose, and
 * so are @handles and acronyms ("KLP48", "MC").
 *
 * One name is one person, whichever group's event the photo is from: Feni's
 * page holds the JKT48 photos and the Quadlips unit photos together, and
 * lists both groups.
 */

/** "Feni II", "Feni (3)", "Feni 2": the series counter after a name, always after a space. */
const COUNTER = /(?:\s+(?:[IVXLCDM]+|\d+)|\s*\(\d+\))$/;
const NAME = /^[A-Z](?=[A-Za-z'’-]*[a-z])[A-Za-z'’-]{1,24}$/;
/** Capitalised words that are not people. */
const NOT_NAMES = new Set([
  "Backstage", "Closing", "Concert", "Cover", "Crowd", "Encore", "Ending", "Fan", "Fans",
  "Finale", "Full", "Group", "Laugh", "Member", "Members", "Opening", "Performance", "Photo",
  "Pout", "Rehearsal", "Selfie", "Show", "Smile", "Squad", "Stage", "Team", "Theater", "Theatre",
  "Unit", "Untitled", "Wave", "Wink",
]);

/** The member names in one title: "Eli & Feni" → ["Eli", "Feni"]. */
export function namesInTitle(title: string | undefined): string[] {
  const text = (title ?? "").trim();
  if (!text || text.startsWith("@")) return [];
  const names: string[] = [];
  for (const part of text.split(/\s*(?:&|,|\+|\band\b)\s*/i)) {
    const name = part.replace(COUNTER, "").trim();
    if (NAME.test(name) && !NOT_NAMES.has(name) && !names.includes(name)) names.push(name);
  }
  return names;
}

/**
 * Who is in a photo, from its title, else from its sequence name. A title
 * that is still a file name names nobody, whatever it looks like.
 */
export function namesInPhoto(photo: Photo, eventTitle?: string): string[] {
  const fromTitle = isFilenameTitle(photo.title, eventTitle) ? [] : namesInTitle(photo.title);
  return fromTitle.length > 0 ? fromTitle : namesInTitle(photo.sequence);
}

function slugPart(text: string): string {
  return text.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** "feni": the member's page address. */
export function memberSlug(name: string): string {
  return slugPart(name);
}

export interface MemberPhoto {
  /** With a readable title (see photoTitle.ts). */
  photo: Photo;
  event: Event;
  /** Position in the event's own photo list. */
  index: number;
}

export interface Member {
  name: string;
  slug: string;
  photos: MemberPhoto[];
  /** Groups of the events the member is photographed at, most recent first (JKT48, Quadlips). */
  groups: string[];
  eventCount: number;
}

let cache: { source: Event[]; members: Member[] } | undefined;

/** Everyone with at least one photo, most photographed first. */
export function getMembers(events: Event[]): Member[] {
  if (cache?.source === events) return cache.members;

  const bySlug = new Map<string, Member & { groupCounts: Map<string, number>; eventSlugs: Set<string> }>();
  for (const event of events) {
    event.photos.forEach((photo, index) => {
      if (!photo.src) return;
      for (const name of namesInPhoto(photo, event.title)) {
        const slug = memberSlug(name);
        if (!slug) continue;
        let m = bySlug.get(slug);
        if (!m) {
          m = { name, slug, photos: [], groups: [], eventCount: 0, groupCounts: new Map(), eventSlugs: new Set() };
          bySlug.set(slug, m);
        }
        const title = readableTitle(photo, event.title, index);
        m.photos.push({ photo: title === photo.title ? photo : { ...photo, title }, event, index });
        if (event.group) m.groupCounts.set(event.group, (m.groupCounts.get(event.group) ?? 0) + 1);
        m.eventSlugs.add(event.slug);
      }
    });
  }

  const members: Member[] = [...bySlug.values()]
    .map(({ groupCounts, eventSlugs, ...m }) => ({
      ...m,
      // Events come newest first, so the first group seen is the latest
      groups: [...groupCounts.keys()],
      eventCount: eventSlugs.size,
    }))
    .sort((a, b) => b.photos.length - a.photos.length || a.name.localeCompare(b.name));

  cache = { source: events, members };
  return members;
}

export function getMember(events: Event[], slug: string): Member | undefined {
  return getMembers(events).find((m) => m.slug === slug);
}

const HAND_PICKED = new Set(todaysFrames);

/**
 * The photo for a member's card: one of them alone, hand-picked for "Today's
 * frame" (a clear face, never a collage), upright if there is one. Members
 * without a hand-picked photo get their first upright one.
 */
export function memberCover(member: Member): MemberPhoto {
  const upright = ({ photo }: MemberPhoto) => (photo.height ?? 0) > (photo.width ?? 0);
  const picked = member.photos.filter(({ photo }) => HAND_PICKED.has(photo.src!));
  const alone = picked.filter(({ photo }) => namesInTitle(photo.title).length === 1);
  return alone.find(upright) ?? alone[0] ?? member.photos.find(upright) ?? picked[0] ?? member.photos[0];
}

/** Who is already named in these photos, most photographed first. */
export function namesInPhotos(photos: Photo[], eventTitle?: string): string[] {
  const counts = new Map<string, number>();
  for (const p of photos) for (const n of namesInPhoto(p, eventTitle)) counts.set(n, (counts.get(n) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([n]) => n);
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Names the photos at `indices` after who is in them (the admin's Name
 * button): "Feni (1)", "Feni (2)"…, numbered on from the event's own
 * "Feni (n)" titles; "Eli & Feni" for two people. The "(n)" form is on
 * purpose: it puts the photos on the member's page and leaves the event
 * page's layout alone, whereas PhotoGrid sets titles ending in a bare
 * number or numeral ("Feni II") apart as a series with its own label.
 */
export function namePhotos(photos: Photo[], indices: ReadonlySet<number>, name: string): Photo[] {
  const who = name.trim().replace(/\s+/g, " ");
  if (!who) return photos;
  const numbered = new RegExp(`^${escapeRegExp(who)} \\((\\d+)\\)$`, "i");
  let n = 0;
  for (const p of photos) n = Math.max(n, Number(numbered.exec(p.title)?.[1] ?? 0));
  return photos.map((p, i) => (indices.has(i) ? { ...p, title: `${who} (${++n})` } : p));
}
