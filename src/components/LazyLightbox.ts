import type { ComponentProps } from "react";
import { preloadable } from "@/lib/preloadable";
import type { Lightbox } from "./Lightbox";

/** The photo viewer, in a file of its own: most of a visit goes by without it. */
export const LazyLightbox = preloadable<ComponentProps<typeof Lightbox>>(() =>
  import("./Lightbox").then((m) => ({ default: m.Lightbox })),
);
