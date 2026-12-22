import { Link } from "react-router";
import { Hanko } from "@/components/Hanko";
import { currentSeason, monthOf, reiwaYear, SEASONS } from "@/lib/japan";
import { useSectionLink } from "@/lib/useSectionLink";

const linkClass =
  "inline-flex min-h-11 items-center px-2 text-sm text-muted underline decoration-transparent underline-offset-4 transition-colors duration-200 hover:text-ink hover:decoration-bloom";

export function Footer() {
  const sectionLink = useSectionLink();
  const now = new Date();
  const month = monthOf(now);
  const season = SEASONS[currentSeason()];

  return (
    <footer className="border-t border-hairline px-4 py-8 sm:px-6 sm:py-10 md:px-10">
      <div className="mx-auto max-w-[1400px]">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-hairline pb-6">
          <Link to="/" className="flex min-h-11 items-center gap-3 font-display text-lg font-bold text-ink">
            <Hanko className="h-10" rough={false} />
            <span>
              Vinzryyy<span className="text-bloom">Saga</span>
            </span>
          </Link>
          {/* No `behavior`: the stylesheet scrolls smoothly, except for reduced motion */}
          <button type="button" onClick={() => window.scrollTo({ top: 0 })} className="btn-line">
            Back to top
            <svg className="h-4 w-4 text-bloom" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
            </svg>
          </button>
        </div>

        <nav className="-mx-2 mt-6 flex flex-wrap pt-4 sm:gap-x-3" aria-label="Footer">
          <Link to="/" className={linkClass}>Home</Link>
          <a href="/#events" onClick={sectionLink("events")} className={linkClass}>Events</a>
          <Link to="/oshi" className={linkClass}>Oshi</Link>
          <Link to="/frames" className={linkClass}>Frames</Link>
          <Link to="/omikuji" className={linkClass}>Omikuji</Link>
          <a href="/#contact" onClick={sectionLink("contact")} className={linkClass}>Contact</a>
        </nav>

        <div className="mt-4 flex flex-col gap-2 text-[13px] leading-6 text-muted sm:flex-row sm:justify-between">
          <p>&copy; {now.getFullYear()} VinzryyySaga. All rights reserved.</p>
          {/* Today in the Japanese calendar: era year, month name, season */}
          <p>
            <span lang="ja" className="font-jp">{reiwaYear(now.getFullYear())} {month.kanji} {season.kanji}</span>{" "}
            <span lang="ja-Latn" className="font-reading italic">{month.reading.toLowerCase()}, {season.reading}</span> ({season.english.toLowerCase()})
          </p>
        </div>
      </div>
    </footer>
  );
}
