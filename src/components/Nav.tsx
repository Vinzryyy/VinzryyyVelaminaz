import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { Hanko } from "@/components/Hanko";
import { useSectionLink } from "@/lib/useSectionLink";

/** Menu entries: an English word with its Japanese twin, like a bilingual shop sign. */
const LINKS: { label: string; jp: string; to?: string; section?: string }[] = [
  { label: "Events", jp: "全巻", section: "events" },
  { label: "Oshi", jp: "推し", to: "/oshi" },
  { label: "Frames", jp: "一覧", to: "/frames" },
  { label: "Omikuji", jp: "おみくじ", to: "/omikuji" },
  { label: "Contact", jp: "連絡", section: "contact" },
];

const wordmark = (
  <span className="font-display text-lg font-bold tracking-wide text-ink">
    Vinzryyy<span className="text-bloom">Saga</span>
  </span>
);

const underlined =
  "font-display text-ink underline decoration-ink/30 underline-offset-4 transition-colors duration-200 group-hover:decoration-bloom";

/** Top bar: the links side by side on wide screens, a menu that unrolls below the bar on phones. */
export function Nav() {
  const { pathname } = useLocation();
  const sectionLink = useSectionLink();
  const [scrolled, setScrolled] = useState(false);
  // The page the menu was opened on, so that going to another page closes it
  const [menuPage, setMenuPage] = useState<string | null>(null);
  const menuOpen = menuPage === pathname;
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeMenu = () => setMenuPage(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenuPage(null);
      menuButton.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const isActive = (to?: string) => !!to && (pathname === to || pathname.startsWith(`${to}/`));

  const menuLink = (l: (typeof LINKS)[number], className: string, children: React.ReactNode) =>
    l.to ? (
      <Link to={l.to} className={className} onClick={closeMenu} aria-current={isActive(l.to) ? "page" : undefined}>
        {children}
      </Link>
    ) : (
      <a
        href={`/#${l.section}`}
        className={className}
        onClick={(e) => {
          closeMenu();
          sectionLink(l.section!)(e);
        }}
      >
        {children}
      </a>
    );

  return (
    <>
      {/* The page dims behind the open phone menu; a tap on it closes the menu */}
      <div
        aria-hidden="true"
        onClick={closeMenu}
        className={`fixed inset-0 z-40 touch-none bg-black/60 transition-opacity duration-200 md:hidden ${
          menuOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <header
        className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow] duration-300 ${
          scrolled || menuOpen ? "bg-sumi shadow-lg shadow-black/30" : "bg-transparent"
        }`}
      >
        {/* Soft shade behind the bar, so the logo and links stay readable over a
            bright photo. It fades out once the bar gets its solid background. */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 -z-10 h-28 bg-gradient-to-b from-black/70 via-black/35 to-transparent transition-opacity duration-300 ${
            scrolled || menuOpen ? "opacity-0" : "opacity-100"
          }`}
        />

        <div
          className={`relative flex items-center justify-between px-2 transition-[height] duration-300 sm:px-4 md:px-10 ${
            scrolled ? "h-12 sm:h-14" : "h-16 sm:h-20"
          }`}
        >
          {/* Phones: menu button, wordmark in the middle, contact */}
          <button
            ref={menuButton}
            type="button"
            className="flex h-12 w-12 flex-col items-center justify-center gap-[5px] md:hidden"
            onClick={() => setMenuPage(menuOpen ? null : pathname)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="phone-menu"
          >
            <span className={`block h-[1.5px] w-5 bg-ink transition-transform duration-300 ${menuOpen ? "translate-y-[6.5px] rotate-45" : ""}`} />
            <span className={`block h-[1.5px] w-5 bg-ink transition-transform duration-300 ${menuOpen ? "scale-x-0" : ""}`} />
            <span className={`block h-[1.5px] w-5 bg-ink transition-transform duration-300 ${menuOpen ? "-translate-y-[6.5px] -rotate-45" : ""}`} />
          </button>
          <Link
            to="/"
            className="absolute left-1/2 flex h-12 -translate-x-1/2 items-center gap-2 md:hidden"
            onClick={closeMenu}
            aria-label="VinzryyySaga, home"
          >
            <Hanko className="h-6" rough={false} />
            {wordmark}
          </Link>
          <a href="/#contact" onClick={(e) => { closeMenu(); sectionLink("contact")(e); }} className="group flex h-12 items-center px-2 text-sm italic md:hidden">
            <span className={underlined}>Contact</span>
          </a>

          {/* Wide screens: wordmark, then every link with its Japanese twin */}
          <Link to="/" className="hidden h-12 items-center gap-2.5 md:flex" aria-label="VinzryyySaga, home">
            <Hanko className={`transition-[height] duration-300 ${scrolled ? "h-7" : "h-9"}`} rough={false} />
            {wordmark}
          </Link>
          <nav className="hidden items-center gap-6 md:flex lg:gap-8" aria-label="Main">
            {LINKS.map((l) => (
              <span key={l.label}>
                {menuLink(
                  l,
                  "group inline-flex min-h-11 items-center gap-1.5",
                  <>
                    <span className={`${underlined} text-[15px] italic ${isActive(l.to) ? "decoration-bloom decoration-2" : ""}`}>{l.label}</span>
                    <span lang="ja" className="font-jp text-xs text-gold">{l.jp}</span>
                  </>,
                )}
              </span>
            ))}
          </nav>
        </div>

        {/* Phone menu: unrolls from under the bar. `inert` keeps its links out of
            the tab order while it is rolled up. */}
        <div
          id="phone-menu"
          inert={!menuOpen}
          className={`grid transition-[grid-template-rows] duration-300 ease-out md:hidden ${menuOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
        >
          <nav className="min-h-0 overflow-hidden" aria-label="Main">
            <ul className="mx-4 divide-y divide-hairline border-t border-hairline pb-3">
              {LINKS.map((l) => (
                <li key={l.label}>
                  {menuLink(
                    l,
                    "flex min-h-16 items-center justify-between gap-4",
                    <>
                      <span className={`font-display text-2xl font-semibold ${isActive(l.to) ? "text-bloom" : "text-ink"}`}>{l.label}</span>
                      <span lang="ja" className="font-brush text-2xl leading-none text-gold">{l.jp}</span>
                    </>,
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
    </>
  );
}
