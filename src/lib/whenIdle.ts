/** How long to wait where the browser can't say it's idle (older Safari). */
const FALLBACK_MS = 1500;

/**
 * Runs `task` once the page has loaded and the browser has nothing more urgent
 * to do. Returns a function that calls it off.
 */
export function whenIdle(task: () => void): () => void {
  let cancel = () => {};
  const wait = () => {
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(task);
      cancel = () => window.cancelIdleCallback(id);
    } else {
      const id = window.setTimeout(task, FALLBACK_MS);
      cancel = () => window.clearTimeout(id);
    }
  };
  if (document.readyState === "complete") {
    wait();
  } else {
    window.addEventListener("load", wait, { once: true });
    cancel = () => window.removeEventListener("load", wait);
  }
  return () => cancel();
}
