import { Suspense, useState } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { preloadable } from "@/lib/preloadable";
import { PAGES, preloadPage } from "@/pages";

function Counter({ name }: { name: string }) {
  const [n, setN] = useState(0);
  return <button onClick={() => setN(n + 1)}>{`${name} ${n}`}</button>;
}
const load = () => Promise.resolve({ default: Counter });

describe("preloadable", () => {
  it("is there at once, without the loading state, when it was fetched ahead", async () => {
    const Page = preloadable(load);
    await Page.preload();
    render(<Suspense fallback="loading"><Page name="taps" /></Suspense>);
    expect(screen.queryByText("loading")).toBeNull();
    expect(screen.getByRole("button", { name: "taps 0" })).toBeInTheDocument();
  });

  it("shows the loading state first when it wasn't", async () => {
    const Page = preloadable(load);
    render(<Suspense fallback="loading"><Page name="taps" /></Suspense>);
    expect(screen.getByText("loading")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "taps 0" })).toBeInTheDocument();
  });

  it("doesn't start over when the fetch ahead finishes while it's open", async () => {
    const Page = preloadable(load);
    const page = () => <Suspense fallback="loading"><Page name="taps" /></Suspense>;
    const { rerender } = render(page());
    fireEvent.click(await screen.findByRole("button", { name: "taps 0" }));
    await act(async () => {
      await Page.preload();
    });
    rerender(page());
    expect(screen.getByRole("button", { name: "taps 1" })).toBeInTheDocument();
  });
});

describe("preloadPage", () => {
  it("doesn't trip over an address without a page", async () => {
    await expect(preloadPage("/no-such-page")).resolves.toBeUndefined();
  });

  it("has one page for every public address", () => {
    expect(PAGES.map((p) => p.path)).toEqual(["/", "/events/:slug", "/frames", "/oshi", "/oshi/:slug", "/omikuji"]);
  });
});
