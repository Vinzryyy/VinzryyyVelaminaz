import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { whenIdle } from "@/lib/whenIdle";

const readyState = (state: DocumentReadyState) => vi.spyOn(document, "readyState", "get").mockReturnValue(state);

describe("whenIdle", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // Older Safari: no requestIdleCallback
    vi.stubGlobal("requestIdleCallback", undefined);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("waits for the page to load, and a moment longer", () => {
    readyState("loading");
    const task = vi.fn();
    whenIdle(task);
    vi.advanceTimersByTime(10_000);
    expect(task).not.toHaveBeenCalled();

    window.dispatchEvent(new Event("load"));
    expect(task).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1500);
    expect(task).toHaveBeenCalledOnce();
  });

  it("lets the browser pick the moment where it can", () => {
    readyState("complete");
    const ask = vi.fn();
    vi.stubGlobal("requestIdleCallback", ask);
    const task = vi.fn();
    whenIdle(task);
    expect(ask).toHaveBeenCalledWith(task);
  });

  it("can be called off before and after the page has loaded", () => {
    const task = vi.fn();
    readyState("loading");
    whenIdle(task)();
    window.dispatchEvent(new Event("load"));
    readyState("complete");
    whenIdle(task)();
    vi.advanceTimersByTime(10_000);
    expect(task).not.toHaveBeenCalled();
  });
});
