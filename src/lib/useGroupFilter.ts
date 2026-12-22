import { useCallback } from "react";
import { useSearchParams } from "react-router";
import { ALL_GROUPS } from "@/lib/data";

/**
 * The chosen group, kept in the address (?group=KLP48) so that Back, reload
 * and a shared link all keep it. Anything that isn't one of `groups` means all.
 */
export function useGroupFilter(groups: string[]): [string, (group: string) => void] {
  const [params, setParams] = useSearchParams();
  const asked = params.get("group")?.toLowerCase();
  const active = groups.find((g) => g.toLowerCase() === asked) ?? ALL_GROUPS;

  const setGroup = useCallback(
    (group: string) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (group === ALL_GROUPS) next.delete("group");
          else next.set("group", group);
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );

  return [active, setGroup];
}
