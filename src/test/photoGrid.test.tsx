import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { PhotoGrid } from "@/components/PhotoGrid";
import { getAllEvents } from "@/lib/data";
import { justifiedRows, photoShape } from "@/lib/justified";
import type { Photo } from "@/lib/types";

const photo = (title: string, extra: Partial<Photo> = {}): Photo => ({ title, story: "", src: `/${title}.webp`, ...extra });

function renderGrid(photos: Photo[], props: { grouped?: boolean; onOpen?: (index: number) => void } = {}) {
  return render(
    <MemoryRouter>
      <PhotoGrid photos={photos} onOpen={props.onOpen ?? (() => {})} grouped={props.grouped} />
    </MemoryRouter>,
  );
}

describe("rows of whole photos", () => {
  const LANDSCAPE = 1.5;
  const PORTRAIT = 2 / 3;

  it("places every photo once, in order", () => {
    const shapes = Array.from({ length: 53 }, (_, i) => (i % 3 ? LANDSCAPE : PORTRAIT));
    const rows = justifiedRows(shapes, 4.4, 3);
    expect(rows[0].start).toBe(0);
    expect(rows.at(-1)!.end).toBe(shapes.length);
    rows.forEach((row, i) => {
      if (i > 0) expect(row.start).toBe(rows[i - 1].end);
      const sum = shapes.slice(row.start, row.end).reduce((a, b) => a + b, 0);
      expect(row.shape).toBeCloseTo(sum);
    });
  });

  it("makes every fourth row bigger, and leaves no lone photo at the end", () => {
    const rows = justifiedRows(Array(22).fill(LANDSCAPE), 4.5, 3);
    expect(rows.map((r) => r.end - r.start)).toEqual([3, 3, 3, 2, 3, 3, 3, 2]);
    const uneven = justifiedRows(Array(10).fill(LANDSCAPE), 4.5);
    expect(uneven.at(-1)!.end - uneven.at(-1)!.start).toBeGreaterThan(1);
  });

  it("copes with one photo, and with none", () => {
    expect(justifiedRows([PORTRAIT], 4.4, 3)).toHaveLength(1);
    expect(justifiedRows([], 4.4, 3)).toEqual([]);
  });

  it("takes a photo without a size for 3:2", () => {
    expect(photoShape({})).toBe(1.5);
    expect(photoShape({ width: 1280, height: 1920 })).toBeCloseTo(PORTRAIT);
  });

  it("knows the size of every photo on the site, so none jumps or is cut off", () => {
    const missing = getAllEvents().flatMap((e) => e.photos.filter((p) => p.src && !(p.width && p.height)).map((p) => p.src));
    expect(missing).toEqual([]);
  });
});

describe("an event's photos", () => {
  const series = [photo("Crowd"), photo("Feni I"), photo("Feni II"), photo("Stage"), photo("Full Squad 1"), photo("Full Squad 2")];

  it("keeps the event's own order, which is also the viewer's", async () => {
    const onOpen = vi.fn();
    renderGrid(series, { onOpen });
    const buttons = screen.getAllByRole("button");
    expect(buttons.map((b) => b.getAttribute("aria-label"))).toEqual(series.map((p) => `View ${p.title}`));
    await userEvent.click(buttons[2]);
    expect(onOpen).toHaveBeenCalledExactlyOnceWith(2);
  });

  it("labels a series, and links a member's name to their page", () => {
    renderGrid(series);
    const [feni, squad] = screen.getAllByRole("heading", { level: 3 });
    expect(within(feni).getByRole("link", { name: "Feni" })).toHaveAttribute("href", "/oshi/feni");
    expect(squad).toHaveTextContent("Full Squad");
    expect(within(squad).queryByRole("link")).toBeNull();
  });

  it("shows one plain grid when grouping is off", () => {
    renderGrid(series, { grouped: false });
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.getAllByRole("button")).toHaveLength(series.length);
  });
});
