/** Kept for the session once the opening stamp has been shown. */
export const SPLASH_SEEN_KEY = "vinzryyy-seal-splash";

/** Whether this visit opens with the stamp (see SealSplash). */
export function splashIsDue(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (sessionStorage.getItem(SPLASH_SEEN_KEY)) return false;
  } catch {
    return false;
  }
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  // Straight to an event or photo link: show the photos, not a curtain
  return window.location.pathname === "/";
}
