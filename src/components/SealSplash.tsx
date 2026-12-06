import { useEffect, useState } from "react";
import { Hanko } from "@/components/Hanko";
import { SEAL_READING } from "@/lib/japan";

const SEEN_KEY = "vinzryyy-seal-splash";
const TOTAL_MS = 1300;

function shouldShow(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (sessionStorage.getItem(SEEN_KEY)) return false;
  } catch {
    return false;
  }
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  // Straight to an event or photo link: show the photos, not a curtain
  return window.location.pathname === "/";
}

/**
 * The opening stamp: on the first visit of a session the name seal is
 * pressed onto a dark screen, then the screen lifts. About a second, once
 * per visit, home page only, skipped with a tap or a key, and never shown to
 * people who ask for reduced motion.
 */
export function SealSplash() {
  const [show, setShow] = useState(shouldShow);

  useEffect(() => {
    if (!show) return;
    try { sessionStorage.setItem(SEEN_KEY, "1"); } catch { /* ignore */ }
    const done = window.setTimeout(() => setShow(false), TOTAL_MS);
    const skip = () => setShow(false);
    window.addEventListener("keydown", skip, { once: true });
    return () => {
      window.clearTimeout(done);
      window.removeEventListener("keydown", skip);
    };
  }, [show]);

  if (!show) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex cursor-pointer flex-col items-center justify-center gap-5 bg-sumi"
      style={{ animation: `seal-splash-out 0.35s ease ${TOTAL_MS - 350}ms forwards` }}
      onClick={() => setShow(false)}
      aria-hidden="true"
    >
      <div style={{ animation: "seal-press 0.5s cubic-bezier(0.2, 0.9, 0.3, 1.2) both" }}>
        <Hanko className="h-32 drop-shadow-[0_8px_30px_rgba(184,57,43,0.35)] sm:h-40" />
      </div>
      <p
        className="font-mono text-[11px] uppercase tracking-[0.4em] text-muted"
        style={{ animation: "fade-up 0.5s ease-out 0.35s both" }}
      >
        {SEAL_READING} · VinzryyySaga
      </p>
    </div>
  );
}
