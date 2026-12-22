import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { gloss } from "@/lib/japan";

/**
 * A small vertical label fixed to the right edge of the screen that names
 * the section you're looking at: 厳選 → 全巻 → 連絡 as you scroll, the way
 * Japanese sites keep a running header down the side. Wide screens only.
 *
 * Sections opt in with `data-edge="全巻"`; `data-edge=""` (the home hero,
 * which has its own big kanji) hides the label.
 */
export function EdgeLabel() {
  const location = useLocation();
  const [label, setLabel] = useState("");

  useEffect(() => {
    let observer: IntersectionObserver | undefined;
    let mutation: MutationObserver | undefined;
    let timer: number | undefined;

    const scan = () => {
      observer?.disconnect();
      const sections = [...document.querySelectorAll<HTMLElement>("[data-edge]")];
      if (sections.length === 0) {
        setLabel("");
        return;
      }
      // A thin band across the middle of the screen: whichever section crosses it wins
      observer = new IntersectionObserver(
        (entries) => {
          const hit = entries.find((e) => e.isIntersecting);
          if (hit) setLabel((hit.target as HTMLElement).dataset.edge ?? "");
        },
        { rootMargin: "-48% 0px -48% 0px" },
      );
      sections.forEach((s) => observer!.observe(s));
    };

    // Pages swap in after a short transition, so look again when the DOM settles
    const rescan = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(scan, 150);
    };
    rescan();
    const main = document.getElementById("main-content");
    if (main) {
      mutation = new MutationObserver(rescan);
      mutation.observe(main, { childList: true, subtree: true });
    }

    return () => {
      window.clearTimeout(timer);
      observer?.disconnect();
      mutation?.disconnect();
    };
  }, [location.pathname]);

  const g = label ? gloss(label) : undefined;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed right-3 top-1/2 z-40 hidden -translate-y-1/2 transition-opacity duration-500 lg:block ${
        label ? "opacity-100" : "opacity-0"
      }`}
    >
      <div key={label} className="flex flex-col items-center gap-3 animate-fade-up">
        <span className="h-10 w-px bg-gradient-to-b from-transparent to-gold/40" />
        <span lang="ja" className="tate-brush font-brush text-lg text-gold/85">{label}</span>
        {g && (
          <span lang="ja-Latn" className="font-reading text-[13px] italic text-muted [writing-mode:vertical-rl]">{g.reading}</span>
        )}
        <span className="h-10 w-px bg-gradient-to-b from-gold/40 to-transparent" />
      </div>
    </div>
  );
}
