/**
 * Arranges photos in rows of equal height without cropping any of them.
 *
 * Only the shapes (width ÷ height) matter: photos drawn at one height fill a
 * row once their shapes add up to the row's own width ÷ height. The breaks are
 * chosen for the whole list at once, the way a typesetter breaks a paragraph
 * into lines, so the last row comes out full too.
 */

export interface PhotoRow {
  /** First photo of the row, and the first one after it. */
  start: number;
  end: number;
  /** Width ÷ height of the whole row. */
  shape: number;
}

/** Every fourth row holds fewer, larger photos, for rhythm. */
const BIG_EVERY = 4;

/**
 * `full` is the width ÷ height to aim for in a normal row, `big` in every
 * fourth one (a smaller number means a taller row).
 */
export function justifiedRows(shapes: number[], full: number, big: number = full): PhotoRow[] {
  // best[p][end]: the cheapest way to place the photos before `end` in a
  // number of rows that leaves p after dividing by four
  const best: ({ cost: number; start: number; shape: number } | undefined)[][] = Array.from({ length: BIG_EVERY }, () => []);
  best[0][0] = { cost: 0, start: 0, shape: 0 };

  for (let end = 1; end <= shapes.length; end++) {
    let shape = 0;
    for (let start = end - 1; start >= 0; start--) {
      shape += shapes[start];
      // Already far too wide: more photos only make it worse
      if (shape > full * 2.5 && start < end - 1) break;
      for (let p = 0; p < BIG_EVERY; p++) {
        const before = best[p][start];
        if (!before) continue;
        const cost = before.cost + Math.log(shape / (p === BIG_EVERY - 1 ? big : full)) ** 2;
        const next = (p + 1) % BIG_EVERY;
        if (cost < (best[next][end]?.cost ?? Infinity)) best[next][end] = { cost, start, shape };
      }
    }
  }

  // Walk back from the cheapest ending
  let end = shapes.length;
  let p = 0;
  for (let i = 1; i < BIG_EVERY; i++) if ((best[i][end]?.cost ?? Infinity) < (best[p][end]?.cost ?? Infinity)) p = i;
  const rows: PhotoRow[] = [];
  while (end > 0) {
    const { start, shape } = best[p][end]!;
    rows.unshift({ start, end, shape });
    end = start;
    p = (p + BIG_EVERY - 1) % BIG_EVERY;
  }
  return rows;
}

/**
 * How much wider than its box a photo is drawn when it fills the box
 * (object-cover): a landscape photo in an upright card is scaled to the card's
 * height and sticks out at the sides. For `sizes`, so the card stays sharp.
 */
export function coverScale(photo: { width?: number; height?: number }, boxShape: number): number {
  return Math.max(1, photoShape(photo) / boxShape);
}

/** Width ÷ height of a photo. One saved without a size counts as 3:2. */
export function photoShape({ width, height }: { width?: number; height?: number }): number {
  return width && height ? width / height : 1.5;
}
