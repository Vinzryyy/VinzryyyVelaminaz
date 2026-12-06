import { Link } from "react-router";
import { Hanko } from "@/components/Hanko";
import { currentSeason, monthOf, reiwaYear, SEASONS } from "@/lib/japan";

const linkClass =
  "font-mono text-xs uppercase tracking-[0.15em] text-muted transition-colors duration-200 hover:text-ink";

export function Footer() {
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });
  const now = new Date();
  const month = monthOf(now);
  const season = SEASONS[currentSeason()];

  return (
    <footer className="border-t border-hairline px-4 py-8 sm:px-6 sm:py-12 md:px-10">
      <div className="mx-auto max-w-[1400px]">
        {/* Top row: brand + back to top */}
        <div className="mb-8 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 font-display text-lg font-bold text-ink/60 transition-colors duration-200 hover:text-ink/80">
            <Hanko className="h-10 opacity-90" rough={false} />
            <span>
              Vinzryyy<span className="text-bloom/60">Saga</span>
            </span>
          </Link>
          <button
            onClick={scrollToTop}
            className="group flex cursor-pointer items-center gap-2 font-mono text-xs uppercase tracking-[0.15em] text-muted transition-colors duration-200 hover:text-ink"
          >
            Back to top
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-hairline transition-all duration-200 group-hover:border-bloom/40 group-hover:-translate-y-0.5">
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
              </svg>
            </span>
          </button>
        </div>

        {/* Divider */}
        <div className="mb-8 h-px bg-hairline" />

        {/* Bottom row */}
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
          <p className="font-mono text-xs text-muted">
            &copy; {new Date().getFullYear()} VinzryyySaga &mdash; All rights reserved.
          </p>

          <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3" aria-label="Footer">
            <Link to="/" className={linkClass}>Home</Link>
            <a href="/#events" className={linkClass}>Events</a>
            <Link to="/oshi" className={linkClass}>Oshi</Link>
            <Link to="/frames" className={linkClass}>Frames</Link>
            <Link to="/omikuji" className={linkClass}>Omikuji</Link>
            <a href="/#contact" className={linkClass}>Contact</a>
          </nav>

          {/* Today in the Japanese calendar: era year, month name, season */}
          <p className="text-center font-jp text-xs text-muted/70 sm:text-right">
            <span lang="ja" aria-hidden="true">
              {reiwaYear(now.getFullYear())} {month.kanji} · {season.kanji}
            </span>
            <span className="mt-1 block font-mono text-[10px] tracking-[0.15em] text-muted/50">
              {month.reading} · {season.reading} ({season.english.toLowerCase()})
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
