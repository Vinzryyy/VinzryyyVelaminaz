import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { Hanko } from "@/components/Hanko";

/** Menu entries: an English word with its Japanese twin, like a bilingual shop sign. */
const LINKS: { label: string; jp: string; to?: string; section?: string }[] = [
  { label: "Events", jp: "全巻", section: "events" },
  { label: "Oshi", jp: "推し", to: "/oshi" },
  { label: "Frames", jp: "一覧", to: "/frames" },
  { label: "Omikuji", jp: "おみくじ", to: "/omikuji" },
  { label: "Contact", jp: "連絡", section: "contact" },
];

/**
 * Top navigation — editorial style matching the reference:
 * "Menu" (italic) left · logo center · "Let's talk / Contact me" right
 */
export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollTo = useCallback(
    (id: string) => (e: React.MouseEvent) => {
      e.preventDefault();
      setMenuOpen(false);
      if (location.pathname === "/") {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      } else {
        navigate("/", { state: { scrollTo: id } });
      }
    },
    [location.pathname, navigate]
  );

  const italicLink =
    "font-display italic text-sm text-ink/80 underline decoration-ink/30 underline-offset-4 transition-colors duration-200 hover:text-ink hover:decoration-ink/60";

  const isActive = (to?: string) => !!to && (location.pathname === to || location.pathname.startsWith(`${to}/`));

  /** One menu entry; `stacked` puts the Japanese under the English (desktop bar). */
  const menuLink = (l: (typeof LINKS)[number], extra = "") => {
    const inner = (
      <>
        <span className={`${italicLink} ${isActive(l.to) ? "text-ink decoration-bloom/70" : ""}`}>{l.label}</span>
        <span lang="ja" className="font-jp text-[11px] not-italic text-gold/60 transition-colors duration-200 group-hover:text-gold">
          {l.jp}
        </span>
      </>
    );
    const cls = `group inline-flex items-baseline gap-1.5 ${extra}`;
    return l.to ? (
      <Link key={l.label} to={l.to} className={cls} onClick={() => setMenuOpen(false)} aria-current={isActive(l.to) ? "page" : undefined}>
        {inner}
      </Link>
    ) : (
      <a key={l.label} href={`/#${l.section}`} onClick={scrollTo(l.section!)} className={cls}>
        {inner}
      </a>
    );
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,backdrop-filter] duration-300 ${
        scrolled || menuOpen
          ? "bg-sumi/95 shadow-lg shadow-black/30 backdrop-blur-md"
          : "bg-transparent"
      }`}
    >
      {/* Soft shade behind the bar, so the logo and links stay readable over a
          bright photo. It fades out once the bar gets its solid background. */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 -z-10 h-28 bg-gradient-to-b from-black/60 via-black/25 to-transparent transition-opacity duration-300 ${
          scrolled || menuOpen ? "opacity-0" : "opacity-100"
        }`}
      />

      {/* Top bar */}
      <div
        className={`flex items-center justify-between px-4 sm:px-6 md:px-10 ${
          scrolled ? "h-12 sm:h-14" : "h-16 sm:h-20"
        }`}
      >
        {/* Left: Hamburger (mobile) / Wordmark (desktop) */}
        <button
          className="flex h-11 w-11 flex-col items-center justify-center gap-[5px] md:hidden"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
        >
          <span
            className={`block h-[1.5px] w-5 bg-ink/80 transition-all duration-300 ${
              menuOpen ? "translate-y-[6.5px] rotate-45" : ""
            }`}
          />
          <span
            className={`block h-[1.5px] w-5 bg-ink/80 transition-all duration-300 ${
              menuOpen ? "scale-x-0 opacity-0" : ""
            }`}
          />
          <span
            className={`block h-[1.5px] w-5 bg-ink/80 transition-all duration-300 ${
              menuOpen ? "-translate-y-[6.5px] -rotate-45" : ""
            }`}
          />
        </button>
        <Link
          to="/"
          className="hidden items-center gap-2.5 md:flex"
          onClick={() => setMenuOpen(false)}
          aria-label="VinzryyySaga, home"
        >
          <Hanko className={`transition-[height] duration-300 ${scrolled ? "h-7" : "h-9"}`} rough={false} />
          <span
            className={`font-display font-bold tracking-wide text-ink/90 ${
              scrolled ? "text-base" : "text-lg"
            }`}
          >
            Vinzryyy<span className="text-bloom">Saga</span>
          </span>
        </Link>

        {/* Center: wordmark (mobile only) */}
        <Link
          to="/"
          className="absolute left-1/2 flex -translate-x-1/2 items-center gap-2 md:hidden"
          onClick={() => setMenuOpen(false)}
          aria-label="VinzryyySaga, home"
        >
          <Hanko className="h-6" rough={false} />
          <span className="font-display text-lg font-bold tracking-wide text-ink/90">
            Vinzryyy<span className="text-bloom">Saga</span>
          </span>
        </Link>

        {/* Right: Links */}
        <nav className="hidden items-center gap-6 md:flex lg:gap-8" aria-label="Main">
          {LINKS.map((l) => menuLink(l))}
        </nav>
        {/* Mobile: single contact link */}
        <a
          href="/#contact"
          onClick={scrollTo("contact")}
          className={`${italicLink} md:hidden`}
        >
          Contact
        </a>
      </div>

      {/* Mobile dropdown menu */}
      <div
        className={`grid border-t border-hairline/50 transition-[grid-template-rows,opacity,border-color] duration-300 md:hidden ${
          menuOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0 border-t-transparent"
        }`}
      >
        <nav className="flex flex-col gap-1 overflow-hidden px-6 py-4" aria-label="Main">
          {LINKS.map((l) => menuLink(l, "py-2"))}
        </nav>
      </div>
    </header>
  );
}
