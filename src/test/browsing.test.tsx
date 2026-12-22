import { describe, it, expect, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { MemoryRouter, useLocation, useNavigate, useNavigationType } from "react-router";
import { usePhotoViewer } from "@/lib/usePhotoViewer";
import { useGroupFilter } from "@/lib/useGroupFilter";
import { useScrollMemory } from "@/lib/scroll";

/** Opens the last of `entries`, with the others behind it in the history. */
function visit<T>(entries: string[], useIt: () => T) {
  const { result } = renderHook(() => ({ it: useIt(), location: useLocation(), navigate: useNavigate() }), {
    wrapper: ({ children }) => <MemoryRouter initialEntries={entries}>{children}</MemoryRouter>,
  });
  return {
    get it() {
      return result.current.it;
    },
    address: () => result.current.location.pathname + result.current.location.search,
    go: (...args: [string, { replace?: boolean; state?: unknown }?] | [number]) =>
      act(() => {
        void (result.current.navigate as (...a: unknown[]) => void)(...args);
      }),
  };
}

describe("the photo viewer and the Back button", () => {
  it("closes the photo on Back and stays on the page, however many photos were viewed", () => {
    const page = visit(["/", "/events/a"], () => usePhotoViewer(5, true));
    act(() => page.it.show(1));
    act(() => page.it.show(2));
    act(() => page.it.show(3));
    expect(page.it.index).toBe(3);
    expect(page.address()).toBe("/events/a?photo=4");
    page.go(-1);
    expect(page.it.index).toBeNull();
    expect(page.address()).toBe("/events/a");
  });

  it("goes back only once when it is closed twice in a row", () => {
    const page = visit(["/", "/events/a"], () => usePhotoViewer(5, true));
    act(() => page.it.show(1));
    act(() => {
      const { close } = page.it;
      close();
      close();
    });
    expect(page.address()).toBe("/events/a");
  });

  it("opens the photo of a shared link, and closing it stays on the page", () => {
    const page = visit(["/", "/events/a?photo=3"], () => usePhotoViewer(5, true));
    expect(page.it.index).toBe(2);
    act(() => page.it.close());
    expect(page.it.index).toBeNull();
    expect(page.address()).toBe("/events/a");
  });

  it.each(["99", "0", "-1", "two", ""])("ignores ?photo=%s", (n) => {
    expect(visit([`/events/a?photo=${n}`], () => usePhotoViewer(5, true)).it.index).toBeNull();
  });

  it("leaves the address alone on a wall, where a number means a different photo each time", () => {
    const page = visit(["/frames?shuffle=7"], () => usePhotoViewer(5, false));
    act(() => page.it.show(4));
    expect(page.it.index).toBe(4);
    expect(page.address()).toBe("/frames?shuffle=7");
  });
});

describe("the group filter", () => {
  const groups = ["All", "JKT48", "KLP48"];

  it("reads the group from the address, and shows all for one it doesn't know", () => {
    expect(visit(["/?group=klp48"], () => useGroupFilter(groups)).it[0]).toBe("KLP48");
    expect(visit(["/?group=nobody"], () => useGroupFilter(groups)).it[0]).toBe("All");
    expect(visit(["/"], () => useGroupFilter(groups)).it[0]).toBe("All");
  });

  it("writes it back next to what is already there, without adding a step to go back through", () => {
    const page = visit(["/oshi", "/frames?shuffle=7"], () => useGroupFilter(groups));
    act(() => page.it[1]("JKT48"));
    expect(page.it[0]).toBe("JKT48");
    expect(page.address()).toBe("/frames?shuffle=7&group=JKT48");
    act(() => page.it[1]("All"));
    expect(page.address()).toBe("/frames?shuffle=7");
    page.go(-1);
    expect(page.address()).toBe("/oshi");
  });
});

describe("where a page opens", () => {
  let y = 0;
  const scroll = (top: number) => {
    y = top;
    window.dispatchEvent(new Event("scroll"));
  };
  const open = (...entries: string[]) => visit(entries, () => useScrollMemory(useLocation(), useNavigationType()));

  beforeEach(() => {
    y = 0;
    Object.defineProperty(window, "scrollY", { configurable: true, get: () => y });
    Object.defineProperty(document.documentElement, "scrollHeight", { configurable: true, value: 6000 });
    window.scrollTo = ((to: ScrollToOptions) => {
      y = to.top ?? 0;
    }) as typeof window.scrollTo;
  });

  it("opens a link at the top, and Back and Forward where you were", () => {
    const page = open("/");
    scroll(1800);
    page.go("/events/a");
    expect(y).toBe(0);
    scroll(300);
    page.go(-1);
    expect(y).toBe(1800);
    page.go(1);
    expect(y).toBe(300);
  });

  it("doesn't move the page for a filter, and Back still finds the place", () => {
    const page = open("/");
    scroll(900);
    page.go("/?group=KLP48", { replace: true });
    expect(y).toBe(900);
    page.go("/events/a");
    page.go(-1);
    expect(y).toBe(900);
  });

  it("opens at a section when the link asks for one", () => {
    const section = document.createElement("section");
    section.id = "events";
    section.getBoundingClientRect = () => ({ top: 1234 - y }) as DOMRect;
    document.body.append(section);
    const page = open("/oshi");
    page.go("/", { state: { scrollTo: "events" } });
    expect(y).toBe(1234);
    section.remove();
  });
});
