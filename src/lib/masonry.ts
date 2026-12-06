import type { FrameRef } from "./frames";

/**
 * Splits photos into columns, each into the shortest column so far. The
 * placement of the first photos never depends on later ones, so loading
 * more at the bottom doesn't shuffle what's already on screen (CSS columns
 * would rebalance everything).
 */
export function masonry(frames: FrameRef[], cols: number): { frame: FrameRef; at: number }[][] {
  const columns: { frame: FrameRef; at: number }[][] = Array.from({ length: cols }, () => []);
  const heights = new Array(cols).fill(0);
  frames.forEach((frame, at) => {
    const { width, height } = frame.photo;
    const ratio = width && height ? height / width : 1.25;
    const shortest = heights.indexOf(Math.min(...heights));
    columns[shortest].push({ frame, at });
    heights[shortest] += ratio;
  });
  return columns;
}
