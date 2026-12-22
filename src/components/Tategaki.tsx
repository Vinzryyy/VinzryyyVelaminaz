import type { ReactNode } from "react";
import { gloss } from "@/lib/japan";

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

const plain = (text: string) => text.toLowerCase().replace(/[’']/g, "");

/**
 * "zenkan, every volume": how a kanji title is read, in italics as foreign
 * words are set, and what it means.
 */
export function Reading({ jp, meaning, className = "" }: { jp: string; meaning?: string; className?: string }) {
  const g = gloss(jp);
  if (!g) return meaning ? <span className={className}>{meaning}</span> : null;
  const text = meaning === undefined || plain(meaning) === plain(g.meaning) ? g.meaning : meaning;
  return (
    <span className={className}>
      <span lang="ja-Latn" className="font-reading italic">{g.reading}</span>
      {text && `, ${text}`}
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
  className = "",
  center = false,
  meaning,
}: {
  jp: string;
  title: string;
  /** Replaces the glossary's meaning. */
  meaning?: string;
  id?: string;
  as?: "h1" | "h2";
  meta?: ReactNode;
  className?: string;
  center?: boolean;
}) {
  // A meaning that only repeats the title ("Today's frame") is left out
  const shown = meaning ?? gloss(jp)?.meaning ?? "";
  return (
    <div className={`flex items-start gap-4 sm:gap-6 ${center ? "justify-center" : ""} ${className}`}>
      <BrushVertical text={jp} className="shrink-0 text-[2.5rem] leading-none text-gold sm:text-5xl md:text-6xl" />
      <div className={`min-w-0 ${center ? "text-left" : "flex-1"}`}>
        <Reading jp={jp} meaning={plain(shown) === plain(title) ? "" : shown} className="block text-sm text-sakura/90" />
        <Tag id={id} className="mt-0.5 font-display text-[1.75rem] font-bold leading-tight text-ink md:text-4xl">
          {title}
        </Tag>
        {meta}
      </div>
    </div>
  );
}
