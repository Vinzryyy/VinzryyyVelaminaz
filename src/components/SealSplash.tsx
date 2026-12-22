import { useEffect, useState } from "react";
import { Hanko } from "@/components/Hanko";
import { SEAL_READING } from "@/lib/japan";
import { SPLASH_SEEN_KEY, splashIsDue } from "@/lib/splash";

const TOTAL_MS = 1300;

/**
 * The opening stamp: on the first visit of a session the name seal is
 * pressed onto a dark screen, then the screen lifts. About a second, once
 * per visit, home page only, skipped with a tap or a key, and never shown to
 * people who ask for reduced motion.
 */
export function SealSplash() {
  const [show, setShow] = useState(splashIsDue);

  useEffect(() => {
    if (!show) return;
    try { sessionStorage.setItem(SPLASH_SEEN_KEY, "1"); } catch { /* ignore */ }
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
        className="font-display text-base italic text-muted"
        style={{ animation: "fade-up 0.5s ease-out 0.35s both" }}
      >
        {SEAL_READING}
      </p>
    </div>
  );
}
