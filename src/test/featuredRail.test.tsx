import { describe, it, expect, vi } from "vitest";
import { act, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { FeaturedRail } from "@/components/FeaturedRail";
import type { Event } from "@/lib/types";

// jsdom has no IntersectionObserver. This one keeps the callback, so a test can
// say when the row comes near the screen.
let comesNear: () => void = () => {};
vi.stubGlobal(
  "IntersectionObserver",
  class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
      comesNear = () => callback([{ isIntersecting: true }]);
    }
    observe() {}
    disconnect() {}
  },
);

function makeEvent(slug: string, overrides: Partial<Event> = {}): Event {
  return {
    slug,
    title: `Title ${slug}`,
    group: "JKT48",
    tateText: "",
    location: "Jakarta",
    date: "August 2026",
    gear: "",
    subtitle: "",
    description: "",
    featured: true,
    photos: [{ title: "p", story: "", src: `/gallery/${slug}/first.webp` }],
    ...overrides,
  };
}

function renderRail(events: Event[]) {
  return render(
    <MemoryRouter>
      <FeaturedRail events={events} />
    </MemoryRouter>,
  );
}

describe("FeaturedRail", () => {
  it("links each event to its page, in the order given", () => {
    renderRail([makeEvent("a"), makeEvent("b", { group: "KLP48" })]);
    const links = within(screen.getByRole("list")).getAllByRole("link");
    expect(links.map((l) => l.getAttribute("href"))).toEqual(["/events/a", "/events/b"]);
    expect(screen.getByRole("link", { name: "All events" })).toHaveAttribute("href", "/#events");
    expect(links[0]).toHaveAccessibleName("Title a — Jakarta, August 2026");
    expect(screen.getByRole("heading", { name: "Featured" })).toBeInTheDocument();
    expect(screen.getByText("01 / 02")).toBeInTheDocument();
    expect(screen.getByText("KLP48")).toBeInTheDocument();
  });

  it("shows the cover photo, falling back to the first photo", () => {
    const { container } = renderRail([
      makeEvent("a", { cover: "/gallery/a/cover.webp" }),
      makeEvent("b"),
    ]);
    const srcs = [...container.querySelectorAll("img")].map((img) => img.getAttribute("src"));
    expect(srcs).toEqual(["/gallery/a/cover.webp", "/gallery/b/first.webp"]);
  });

  it("loads every cover once the row comes near, also the ones off to the side", () => {
    const { container } = renderRail([makeEvent("a"), makeEvent("b"), makeEvent("c")]);
    const loading = () => [...container.querySelectorAll("img")].map((img) => img.getAttribute("loading"));
    expect(loading()).toEqual(["lazy", "lazy", "lazy"]);
    act(() => comesNear());
    expect(loading()).toEqual(["eager", "eager", "eager"]);
  });

  it("tells the stylesheet how many cards the row has, which sets how far it slides", () => {
    renderRail([makeEvent("a"), makeEvent("b"), makeEvent("c")]);
    expect(screen.getByRole("region", { name: "Featured" }).style.getPropertyValue("--cards")).toBe("3");
  });

  it("draws a placeholder instead of an image for an event with no photos", () => {
    const { container } = renderRail([makeEvent("a", { photos: [] })]);
    expect(container.querySelector("img")).toBeNull();
    expect(within(screen.getByRole("list")).getByRole("link")).toHaveAttribute("href", "/events/a");
  });
});
