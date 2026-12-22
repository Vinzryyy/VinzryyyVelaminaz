import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Reading, SectionHeading } from "@/components/Tategaki";

describe("Japanese titles", () => {
  it("say how the word is read and what it means", () => {
    render(<SectionHeading jp="全巻" title="Events" />);
    expect(screen.getByRole("heading", { name: "Events" })).toBeInTheDocument();
    expect(screen.getByText("zenkan").parentElement).toHaveTextContent("zenkan, every volume");
  });

  it("leave the meaning out when it only repeats the title", () => {
    const { container } = render(<SectionHeading jp="今日の一枚" title="Today’s frame" />);
    expect(screen.getByText("kyō no ichimai").parentElement).toHaveTextContent(/^kyō no ichimai$/);
    expect(container.textContent!.match(/today.s frame/gi)).toHaveLength(1);
  });

  it("can carry their own meaning, and show nothing for an unknown word", () => {
    const { container, rerender } = render(<Reading jp="連絡" meaning="say hello" />);
    expect(container).toHaveTextContent("renraku, say hello");
    rerender(<Reading jp="?" />);
    expect(container).toBeEmptyDOMElement();
  });
});
