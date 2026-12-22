/**
 * Filter chips for a page of events, members or photos. One row that swipes
 * sideways on phones. `children` adds buttons that aren't groups, like Shuffle.
 */
export function GroupFilter({
  groups,
  active,
  onChange,
  count,
  label,
  children,
}: {
  groups: string[];
  active: string;
  onChange: (group: string) => void;
  /** How many things a group holds. */
  count: (group: string) => number;
  label: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="swipe-row" role="group" aria-label={label}>
      {/* "All" plus a single group is no choice */}
      {groups.length > 2 &&
        groups.map((g) => (
          <button key={g} type="button" onClick={() => onChange(g)} aria-pressed={g === active} className="btn-line">
            {g}
            <span className={`tabular-nums ${g === active ? "text-sakura" : "text-muted"}`}>{count(g)}</span>
          </button>
        ))}
      {children}
    </div>
  );
}
