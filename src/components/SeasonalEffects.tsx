import { currentSeason, type Season } from "@/lib/japan";

/**
 * What drifts across the page follows Japan's seasons (季節): cherry
 * blossom in spring, fireflies in summer, maple leaves in autumn, snow in
 * winter. Add `?season=summer` (or spring, autumn, winter) to the URL to
 * preview another season. Purely decorative, mounted once in the root
 * layout, and hidden for people who ask for reduced motion (index.css).
 *
 * It runs on every page all the time, so it has to cost next to nothing: only
 * position and opacity are animated, with as few moving elements as possible
 * and no blur filters, which are worked out again for every frame.
 */

const isMobile = typeof window !== "undefined" && window.matchMedia("(max-width: 768px)").matches;
const season: Season = currentSeason();

/* ── Shared particle maths ─────────────────────────────────────── */

type Depth = "far" | "mid" | "near";
const DEPTHS: Depth[] = ["far", "mid", "near"];
const DEPTH_CONFIG: Record<Depth, { scale: [number, number]; speed: number; opacity: [number, number]; z: number }> = {
  far:  { scale: [0.3, 0.45], speed: 1.4, opacity: [0.12, 0.18], z: 4 },
  mid:  { scale: [0.5, 0.75], speed: 1.0, opacity: [0.2, 0.3],   z: 5 },
  near: { scale: [0.8, 1.1],  speed: 0.7, opacity: [0.3, 0.45],  z: 6 },
};

function particle(i: number) {
  const depth = DEPTHS[i % 3];
  const cfg = DEPTH_CONFIG[depth];
  const t = (i * 0.618) % 1; // golden-ratio spread
  return {
    i,
    depth,
    cfg,
    t,
    left: `${(i * 7.3 + Math.sin(i * 1.7) * 10 + 50) % 100}%`,
    delay: `${(i * 0.65) % 12}s`,
    scale: cfg.scale[0] + t * (cfg.scale[1] - cfg.scale[0]),
    opacity: cfg.opacity[0] + t * (cfg.opacity[1] - cfg.opacity[0]),
    rotate: (i * 41) % 360,
    drift: ((i % 5) - 2) * 55,
  };
}

/* ── Spring: cherry blossom (桜) ───────────────────────────────── */

const PETAL_PATH = "M10 1 C12 5, 18 8, 10 18 C2 8, 8 5, 10 1Z";
const PETAL_COLORS = ["212,148,90", "232,196,160", "240,210,180", "245,230,210", "196,112,58"];

/* ── Autumn: maple leaves (紅葉) ───────────────────────────────── */

const MAPLE_PATH =
  "M12 1 L13.6 6.2 L17.6 4.4 L16.4 8.8 L21.6 8.4 L18 12 L21 14.2 L15.4 14.4 L16.2 19 L12.8 16.4 L12.6 23 L11.4 23 L11.2 16.4 L7.8 19 L8.6 14.4 L3 14.2 L6 12 L2.4 8.4 L7.6 8.8 L6.4 4.4 L10.4 6.2 Z";
const MAPLE_COLORS = ["184,57,43", "201,92,48", "212,148,90", "201,164,92", "160,48,40"];

function Falling({ count, shape }: { count: number; shape: "petal" | "maple" }) {
  const colors = shape === "petal" ? PETAL_COLORS : MAPLE_COLORS;
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const p = particle(i);
        const rgb = colors[i % colors.length];
        const fill = `rgba(${rgb},${p.depth === "far" ? 0.35 : shape === "maple" ? 0.6 : 0.5})`;
        return (
          <div
            key={i}
            className="season-particle absolute top-0"
            style={{
              left: p.left,
              "--petal-rot": `${p.rotate}deg`,
              "--petal-drift": `${p.drift}px`,
              "--petal-opacity": String(shape === "maple" ? p.opacity * 1.25 : p.opacity),
              animation: `sakura-drift ${(8 + (i % 6)) * p.cfg.speed * (shape === "maple" ? 1.15 : 1)}s ${p.delay} infinite ease-in`,
              zIndex: p.cfg.z,
            } as React.CSSProperties}
          >
            {shape === "petal" ? (
              <svg width="20" height="22" viewBox="0 0 20 22" style={{ transform: `scale(${p.scale})` }}>
                <path d={PETAL_PATH} fill={fill} />
                <path d={PETAL_PATH} fill="none" stroke={`rgba(${rgb},0.25)`} strokeWidth="0.4" />
              </svg>
            ) : (
              <svg width="24" height="24" viewBox="0 0 24 24" style={{ transform: `scale(${p.scale * 1.15})` }}>
                <path d={MAPLE_PATH} fill={fill} />
              </svg>
            )}
          </div>
        );
      })}
    </>
  );
}

/* ── Winter: snow (雪) ─────────────────────────────────────────── */

/** Size of the patch of sky that one group of flakes falls in, in px. */
const PATCH = { width: 260, height: 390 };
const FLAKES_PER_GROUP = 3;

/** Three flakes painted onto one element, so they fall as a single layer. */
function flakes(group: number, depth: Depth) {
  const soft = depth === "far";
  return Array.from({ length: FLAKES_PER_GROUP }, (_, n) => {
    const t = ((group * FLAKES_PER_GROUP + n) * 0.618) % 1;
    const radius = (1.2 + t * 2.4) * (depth === "near" ? 1.4 : depth === "mid" ? 1 : 0.8) + (soft ? 1.2 : 0);
    const x = 10 + ((group * 71 + n * 97) % (PATCH.width - 20));
    const y = 10 + n * (PATCH.height / FLAKES_PER_GROUP) + ((group * 43 + n * 29) % 100);
    const middle = soft ? 0.3 : 0.5;
    return `radial-gradient(circle ${radius.toFixed(1)}px at ${x}px ${y}px, rgba(255,250,244,0.95), rgba(255,250,244,${middle}) 55%, rgba(255,250,244,0))`;
  }).join(",");
}

function Snow({ groups }: { groups: number }) {
  return (
    <>
      {Array.from({ length: groups }, (_, i) => {
        const p = particle(i);
        const seconds = (13 + (i % 5) * 1.5) * p.cfg.speed;
        return (
          <div
            key={i}
            className="season-particle absolute top-0"
            style={{
              ...PATCH,
              // Spread over the width, with half a patch hanging over either side
              left: `calc(${((i + 0.5) / groups) * 100}% - ${PATCH.width / 2}px)`,
              background: flakes(i, p.depth),
              "--snow-opacity": String(Math.min(0.85, p.opacity * 2.2)),
              "--snow-sway": `${12 + (i % 4) * 8}px`,
              // A negative delay: the snow is already falling when the page opens
              animation: `snow-fall ${seconds}s ${(-seconds * p.t).toFixed(2)}s infinite linear`,
              zIndex: p.cfg.z,
            } as React.CSSProperties}
          />
        );
      })}
    </>
  );
}

/* ── Summer: fireflies (蛍) ────────────────────────────────────── */

function Fireflies({ count }: { count: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const p = particle(i);
        return (
          <div
            key={i}
            className="season-particle absolute rounded-full"
            style={{
              left: p.left,
              top: `${30 + ((i * 37) % 65)}%`,
              width: 4,
              height: 4,
              background: "rgba(236,246,170,0.95)",
              boxShadow: "0 0 6px 2px rgba(222,240,140,0.55), 0 0 18px 6px rgba(222,240,140,0.18)",
              "--fly-x": `${((i % 5) - 2) * 26}px`,
              "--fly-y": `${-20 - (i % 4) * 14}px`,
              animation: `firefly-drift ${12 + (i % 6) * 2}s ${(i * 0.9) % 10}s infinite ease-in-out alternate, firefly-glow ${2.2 + (i % 4) * 0.7}s ${(i * 0.4) % 3}s infinite ease-in-out`,
              zIndex: p.cfg.z,
            } as React.CSSProperties}
          />
        );
      })}
    </>
  );
}

export function SeasonalEffects() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-[5] overflow-hidden"
      aria-hidden="true"
      data-season={season}
    >
      {season === "spring" && <Falling count={isMobile ? 9 : 20} shape="petal" />}
      {season === "autumn" && <Falling count={isMobile ? 8 : 16} shape="maple" />}
      {season === "winter" && <Snow groups={isMobile ? 6 : 12} />}
      {season === "summer" && <Fireflies count={isMobile ? 9 : 18} />}
    </div>
  );
}
