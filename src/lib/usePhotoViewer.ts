import { useCallback, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router";

interface ViewerState {
  /** The photo that's open. */
  photo: number;
  /** True when opening it added a history entry (false for a shared ?photo= link). */
  pushed: boolean;
}

/**
 * Which photo the viewer shows, kept in the browser history. Opening one adds
 * a history entry, so the phone's Back button closes the photo and stays on
 * the page.
 *
 * `inUrl` also writes the photo to the address (?photo=12). Only for pages
 * where that number always means the same photo: one event, not a wall that
 * can be filtered or shuffled.
 */
export function usePhotoViewer(count: number, inUrl: boolean) {
  const location = useLocation();
  const navigate = useNavigate();
  const viewer = (location.state as { viewer?: ViewerState } | null)?.viewer;

  const asked = inUrl ? Number(new URLSearchParams(location.search).get("photo")) - 1 : (viewer?.photo ?? -1);
  const index = Number.isInteger(asked) && asked >= 0 && asked < count ? asked : null;
  const isOpen = index !== null;
  const pushed = viewer?.pushed ?? false;

  const show = useCallback(
    (photo: number) => {
      const search = new URLSearchParams(location.search);
      if (inUrl) search.set("photo", String(photo + 1));
      navigate(
        { search: search.toString() },
        { replace: isOpen, state: { viewer: { photo, pushed: isOpen ? pushed : true } } },
      );
    },
    [navigate, location.search, inUrl, isOpen, pushed],
  );

  // One close per opening: a second Esc or tap must not go back another page
  const closing = useRef(false);
  useEffect(() => {
    closing.current = false;
  }, [location.key]);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    if (pushed) {
      navigate(-1);
      return;
    }
    const search = new URLSearchParams(location.search);
    search.delete("photo");
    navigate({ search: search.toString() }, { replace: true });
  }, [navigate, location.search, pushed]);

  return { index, show, close };
}
