import { memo, useRef, useState, type CSSProperties } from "react";
import { photoShape } from "@/lib/justified";
import type { Photo } from "@/lib/types";
import { placeholder } from "@/lib/data";
import { ResponsiveImg } from "./ResponsiveImg";

/**
 * One photo on an event page or a photo wall, shown whole: the frame takes the
 * photo's own shape. Pointing at it, or tabbing to it, names it. Phones get
 * the photo alone, and the name in the viewer.
 */
export const PhotoFrame = memo(function PhotoFrame({
  photo,
  index,
  onOpen,
  detail,
  crop,
  sizes,
  style,
}: {
  photo: Photo;
  /** Place in the list the viewer pages through. */
  index: number;
  onOpen: (index: number) => void;
  /** Second line under the name: the event, or the camera settings. */
  detail?: string;
  /** An aspect class ("aspect-square") to crop to, instead of the whole photo. */
  crop?: string;
  /** Width the photo is drawn at, so the browser can pick a small enough copy. */
  sizes: string;
  style?: CSSProperties;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const seen = useRef(false);

  const open = () => {
    if (!failed) return onOpen(index);
    setFailed(false);
    setLoaded(false);
    setAttempt((n) => n + 1);
  };

  return (
    <button
      type="button"
      data-photo={index}
      onClick={open}
      aria-label={failed ? `${photo.title} didn’t load. Try again` : `View ${photo.title}${detail ? `, ${detail}` : ""}`}
      className={`photo-frame group relative block w-full min-w-0 cursor-pointer overflow-hidden rounded-[2px] bg-card text-left focus-visible:z-10 ${crop ?? ""}`}
      style={{ aspectRatio: crop ? undefined : photoShape(photo), ...style }}
    >
      {!photo.src && <span className="absolute inset-0" style={{ background: placeholder(index) }} />}

      {photo.src && !failed && (
        <ResponsiveImg
          key={attempt}
          ref={(img) => {
            // A photo from the cache can finish before onLoad is attached
            if (img?.complete && img.naturalWidth > 0 && !seen.current) {
              seen.current = true;
              setLoaded(true);
            }
          }}
          src={photo.src}
          alt={photo.title}
          width={photo.width}
          height={photo.height}
          loading="lazy"
          decoding="async"
          draggable={false}
          sizes={sizes}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`absolute inset-0 h-full w-full object-cover motion-reduce:transition-none ${loaded ? "opacity-100" : "opacity-0"}`}
        />
      )}

      {failed && (
        <span className="absolute inset-0 flex items-center justify-center px-3 text-center text-sm text-muted" aria-hidden="true">
          Didn’t load. Try again
        </span>
      )}

      <span
        aria-hidden="true"
        className="frame-veil pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-black/10 to-transparent p-3 opacity-0 transition-opacity duration-200 group-focus-visible:opacity-100"
      >
        <span className="font-display text-sm font-semibold text-white">{photo.title}</span>
        {detail && <span className="mt-0.5 line-clamp-2 text-xs text-white/85">{detail}</span>}
      </span>
    </button>
  );
});
