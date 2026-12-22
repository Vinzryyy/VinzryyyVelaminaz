import { useEffect, useState } from "react";

/**
 * `pick(window width)`, kept up to date when the window is resized.
 * Define `pick` outside the component, so it stays the same function.
 */
export function useByWidth(pick: (width: number) => number): number {
  const [value, setValue] = useState(() => pick(typeof window === "undefined" ? 1280 : window.innerWidth));
  useEffect(() => {
    const onResize = () => setValue(pick(window.innerWidth));
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, [pick]);
  return value;
}
