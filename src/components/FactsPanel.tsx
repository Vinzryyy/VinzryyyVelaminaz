import { Fragment } from "react";
import type { Event } from "@/lib/types";

/** Where and when an event was, and the camera. */
export function FactsPanel({ event }: { event: Event }) {
  const facts = [
    { label: "Where", value: event.location },
    { label: "When", value: event.date },
    { label: "Shot on", value: event.gear },
  ].filter((f) => f.value);

  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-[15px] leading-6">
      {facts.map(({ label, value }) => (
        <Fragment key={label}>
          <dt className="text-muted">{label}</dt>
          <dd className="text-ink">{value}</dd>
        </Fragment>
      ))}
    </dl>
  );
}
