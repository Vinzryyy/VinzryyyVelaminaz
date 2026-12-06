import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { PhotoManager } from "@/components/admin/PhotoManager";
import type { Event, Photo } from "@/lib/types";

// The HEIC converter that uploads pull in starts a Web Worker on import, and jsdom has none
vi.mock("heic2any", () => ({ default: vi.fn() }));

const photos: Photo[] = ["IMG_1", "IMG_2", "IMG_3", "IMG_4", "Eli (1)"].map((title) => ({
  title,
  story: "",
  src: `/g/${title}.webp`,
}));
const event = { slug: "ev", title: "Test Event", group: "JKT48", date: "", location: "", photos } as unknown as Event;

function setup() {
  const onChange = vi.fn();
  render(<PhotoManager event={event} onChange={onChange} onCoverChange={() => {}} />);
  const tick = (n: number, shiftKey = false) =>
    fireEvent.click(screen.getByRole("button", { name: `Select photo ${n}` }), { shiftKey });
  const titles = () => (onChange.mock.lastCall?.[0] as Photo[]).map((p) => p.title);
  return { onChange, tick, titles };
}

describe("naming photos in the admin's Photos tab", () => {
  it("ticks a whole run with shift-click, and Name titles the run after who's in it", () => {
    const { onChange, tick, titles } = setup();
    tick(1);
    tick(3, true);
    const pressed = [1, 2, 3, 4].map(
      (n) => screen.getByRole("button", { name: `Select photo ${n}` }).getAttribute("aria-pressed"),
    );
    expect(pressed).toEqual(["true", "true", "true", "false"]);

    fireEvent.change(screen.getByLabelText("Who's in the selected photos"), { target: { value: "Feni" } });
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    expect(onChange).toHaveBeenCalled();
    expect(titles()).toEqual(["Feni (1)", "Feni (2)", "Feni (3)", "IMG_4", "Eli (1)"]);
    // The selection is cleared once they're named
    expect(screen.getByRole("button", { name: "Select photo 1" }).getAttribute("aria-pressed")).toBe("false");
  });

  it("offers the names already in the event as one-click picks", () => {
    const { tick, titles } = setup();
    tick(4);
    fireEvent.click(screen.getByRole("button", { name: "Eli" }));
    expect(titles()).toEqual(["IMG_1", "IMG_2", "IMG_3", "Eli (2)", "Eli (1)"]);
  });
});
