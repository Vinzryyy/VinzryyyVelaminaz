import { useCallback, type MouseEvent } from "react";
import { useLocation, useNavigate } from "react-router";

/**
 * Click handler for links to a section of the home page (`href="/#events"`):
 * scrolls there on the home page, and opens the home page at that section
 * from anywhere else.
 */
export function useSectionLink() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return useCallback(
    (id: string) => (e: MouseEvent) => {
      // A new tab or window: the browser follows the href itself
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      // No `behavior`: the stylesheet scrolls smoothly, except for reduced motion
      if (pathname === "/") document.getElementById(id)?.scrollIntoView();
      else navigate("/", { state: { scrollTo: id } });
    },
    [navigate, pathname],
  );
}
