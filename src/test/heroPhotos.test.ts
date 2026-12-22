import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { heroPhotos } from "@/content/heroPhotos";

describe("heroPhotos", () => {
  it("has photos to rotate through", () => {
    expect(heroPhotos.length).toBeGreaterThan(1);
  });

  // A typo here would leave the first screen of the site black
  it.each(heroPhotos.flatMap((s) => [s.wide, s.tall, s.left, s.right]))("%s exists", (src) => {
    expect(existsSync(join(process.cwd(), "public", src))).toBe(true);
  });

  it("never repeats a hero photo", () => {
    const wide = heroPhotos.map((s) => s.wide);
    expect(new Set(wide).size).toBe(wide.length);
  });
});
