import { memo } from "react";
import type { Event, Photo } from "@/lib/types";
import { namesInTitle } from "@/lib/members";
import { isFilenameTitle } from "@/lib/photoTitle";
import { parseVolumeLabel } from "@/lib/japan";
import { placeholder } from "@/lib/data";
import { BrushVertical } from "./Tategaki";
import { Hanko } from "./Hanko";
import { ResponsiveImg } from "./ResponsiveImg";
import { foldClass, isSpread, photoBox, type BookSize } from "@/lib/book";

/**
 * The pages of the photo book the viewer opens (see Lightbox.tsx). Everything
 * is drawn at a size given in pixels, because a turning page is the same
 * picture cut into strips, and the strips have to line up.
 */

/** The name set large: the member, or the photo's own title. */
function headline(photo: Photo, event: Event): string {
  if (isFilenameTitle(photo.title, event.title) || photo.title.startsWith("Photo ")) return event.title;
  return namesInTitle(photo.title).join(" & ") || photo.title;
}

/** As large as the longest word allows. */
function headlineSize(text: string, width: number, max: number): number {
  const longest = Math.max(...text.split(" ").map((w) => w.length));
  return Math.min(max, width / (longest * 0.62));
}

interface SpreadProps {
  photo: Photo;
  event: Event;
  /** Position in the viewer's list, printed as the page number. */
  index: number;
  size: BookSize;
  /** Left out on the live spread, where the viewer puts its zoomable photo on top. */
  sizes?: string;
}

/** One photo's two facing pages (or its one page, on a phone). */
export const Spread = memo(function Spread({ photo, event, index, size, sizes }: SpreadProps) {
  const { pageW, pageH, single } = size;
  const box = photoBox(photo, size);
  const across = !single && isSpread((photo.width ?? 3) / (photo.height ?? 2));
  const name = headline(photo, event);
  const volume = parseVolumeLabel(event.tateText);
  const pad = pageW * (single ? 0.06 : 0.1);

  return (
    <div className="pbook-paper relative" style={{ width: single ? pageW : pageW * 2, height: pageH }} aria-hidden="true">
      {single ? (
        <div className="absolute inset-x-0 bottom-0 flex flex-col" style={{ top: box.top + box.height, padding: pad, paddingTop: pad * 0.8 }}>
          <p className="font-display font-black leading-[0.92] tracking-tight" style={{ fontSize: headlineSize(name, pageW * 0.86, pageW * (name.includes(" ") ? 0.125 : 0.2)) }}>
            {name}
          </p>
          {photo.story && <p className="mt-2 max-w-[24ch] font-display text-[17px] italic leading-snug">{photo.story}</p>}
          {/* Under a landscape photo there's room for the theme, brushed large */}
          {volume?.theme && pageH - box.top - box.height > pageW * 0.9 && (
            <span className="absolute right-[6%] bottom-[17%] text-shu" style={{ fontSize: pageW * 0.24 }}>
              <BrushVertical text={volume.theme} className="leading-none" />
            </span>
          )}
          <div className="mt-auto flex items-end gap-3 pt-2">
            <Hanko className="h-12" rough={false} />
            <p className="flex-1 text-[13px] leading-[1.35] opacity-75">
              {event.location}
              <br />
              {event.date}
            </p>
            <span className="font-display text-sm tabular-nums">{index + 1}</span>
          </div>
        </div>
      ) : (
        !across && (
          <div className="absolute inset-y-0 left-0 flex flex-col" style={{ width: pageW, padding: pad }}>
            <div className="flex items-start justify-between">
              {volume?.theme ? (
                <span className="text-shu" style={{ fontSize: pageW * 0.15 }}>
                  <BrushVertical text={volume.theme} className="leading-none" />
                </span>
              ) : <span />}
              <span className="h-14"><Hanko className="h-14" rough={false} /></span>
            </div>
            <div className="mt-auto">
              <p className="font-display font-black leading-[0.9] tracking-tight" style={{ fontSize: headlineSize(name, pageW * 0.8, pageW * 0.27) }}>
                {name}
              </p>
              {photo.story && (
                <p className="max-w-[24ch] font-display italic leading-snug" style={{ fontSize: Math.max(15, pageW * 0.042), marginTop: pageW * 0.035 }}>
                  {photo.story}
                </p>
              )}
              <p className="leading-snug opacity-70" style={{ fontSize: Math.max(12, pageW * 0.026), marginTop: pageW * 0.05 }}>
                {event.location}
                <br />
                {event.date}
              </p>
            </div>
          </div>
        )
      )}

      {photo.src ? (
        <ResponsiveImg
          src={photo.src}
          alt=""
          decoding="sync"
          draggable={false}
          className="absolute max-w-none object-cover"
          style={box}
          sizes={sizes ?? `${Math.round(box.width)}px`}
        />
      ) : (
        <div className="absolute" style={{ ...box, background: placeholder(index) }} />
      )}
      <div className={`pointer-events-none absolute inset-0 ${foldClass(photo, size)}`} />
    </div>
  );
});

/** The closed book: dark red cloth with the title slip, like a bound volume. */
export function BookCover({ event, size }: { event: Event; size: BookSize }) {
  const { pageW, pageH } = size;
  return (
    <div className="pbook-cloth relative flex flex-col justify-between" style={{ width: pageW, height: pageH, padding: pageW * 0.09 }} aria-hidden="true">
      {event.tateText ? (
        <span className="self-start bg-washi px-2 py-3 text-sumi" style={{ fontSize: pageW * 0.05 }}>
          <BrushVertical text={event.tateText} oneColumn className="leading-none" />
        </span>
      ) : <span />}
      <div>
        <p className="font-display font-black leading-[0.95] text-washi" style={{ fontSize: headlineSize(event.title, pageW * 0.78, pageW * 0.15) }}>
          {event.title}
        </p>
        <p className="mt-3 text-washi/75" style={{ fontSize: Math.max(13, pageW * 0.03) }}>{event.date}</p>
      </div>
    </div>
  );
}
