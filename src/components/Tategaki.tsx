import type { ReactNode } from "react";
import { glossCaption } from "@/lib/japan";

/**
 * Big vertical brush titles (縦書き), the way Japanese sites set a section's
 * name down the side instead of in a small label. Each one carries its
 * reading and meaning, so the kanji says something to people who can't read
 * it.
 */

/** Characters per column before wrapping: 写真記録 → 写真 / 記録, 今日の一枚 → 今日の / 一枚. */
function perColumn(text: string): number {
  const n = [...text].length;
  if (n <= 2) return n;
  return n === 4 ? 2 : 3;
}

/** Vertical brush text. Long words wrap into a second column, right to left, unless `oneColumn`. */
export function BrushVertical({
  text,
  className = "",
  oneColumn = false,
}: {
  text: string;
  className?: string;
  /** Keep it in a single column (a volume number reads best unbroken: 第十六巻). */
  oneColumn?: boolean;
}) {
  const rows = oneColumn ? [...text].length : perColumn(text);
  return (
    <span
      lang="ja"
      aria-hidden="true"
      className={`tate-brush inline-block font-brush ${className}`}
      style={{ maxHeight: `${rows * 1.08 + 0.2}em` }}
    >
      {text}
    </span>
  );
}

/**
 * Section heading: the Japanese word big and vertical on the left, its
 * reading and meaning as a small line above the English title.
 */
export function SectionHeading({
  jp,
  title,
  id,
  as: Tag = "h2",
  meta,
  children,
  className = "",
  center = false,
  caption: captionOverride,
}: {
  jp: string;
  title: ReactNode;
  /** Replaces the glossary's "reading · meaning" line. */
  caption?: string;
  id?: string;
  as?: "h1" | "h2";
  meta?: ReactNode;
  children?: ReactNode;
  className?: string;
  center?: boolean;
}) {
  const caption = captionOverride ?? glossCaption(jp);
  return (
    <div className={`flex items-start gap-4 sm:gap-6 ${center ? "justify-center" : ""} ${className}`}>
      <BrushVertical text={jp} className="shrink-0 text-[2.5rem] leading-none text-gold/80 sm:text-5xl md:text-6xl" />
      <div className={`min-w-0 pt-1 ${center ? "text-left" : "flex-1"}`}>
        {caption && (
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-sakura/70">
            <span lang="ja" className="sr-only">{jp}: </span>
            {caption}
          </p>
        )}
        <Tag id={id} className="mt-1 font-display text-2xl font-bold text-ink md:text-3xl">
          {title}
        </Tag>
        {meta}
        {!center && <div className="mt-3 h-px bg-gradient-to-r from-hairline to-transparent" />}
        {children}
      </div>
    </div>
  );
}
