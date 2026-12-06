import { useId } from "react";
import { SEAL_READING, SEAL_TEXT } from "@/lib/japan";
import { FONT_SIZE, sealLayout } from "@/lib/hankoLayout";

/**
 * The red name seal (落款), like the stamp a Japanese artist presses next to
 * their signature: Vinzryyy in katakana, white on vermilion, with uneven
 * ink so it reads as pressed rather than printed.
 *
 * Size it with a height class (h-10, h-32…); the width follows.
 */
export function Hanko({
  className = "",
  text = SEAL_TEXT,
  title,
  rough = true,
}: {
  className?: string;
  text?: string;
  /** Accessible name. Without one the seal is decorative and hidden from screen readers. */
  title?: string;
  /** Ink texture, for big seals. Turn it off below about h-16, where it just looks dirty. */
  rough?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const { width, height, glyphs } = sealLayout(text);
  const filter = rough ? `url(#ink-${id})` : undefined;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`block w-auto shrink-0 ${className}`}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      {rough && (
        <defs>
          <filter id={`ink-${id}`} x="-5%" y="-5%" width="110%" height="110%">
            {/* Ragged edges */}
            <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="7" result="warp" />
            <feDisplacementMap in="SourceGraphic" in2="warp" scale="5" xChannelSelector="R" yChannelSelector="G" result="ragged" />
            {/* Specks where the ink didn't take. The noise sits around 0.5
                (95% of it below 0.70), so cutting only above ~0.70 leaves
                specks on about 4% of the seal, a few pixels across */}
            <feTurbulence type="fractalNoise" baseFrequency="0.11" numOctaves="2" seed="3" result="grain" />
            <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -25 18.25" result="specks" />
            <feComposite in="ragged" in2="specks" operator="in" />
          </filter>
        </defs>
      )}
      <g filter={filter}>
        <rect x="0" y="0" width={width} height={height} rx="12" fill="var(--color-shu, #b8392b)" />
        <rect x="8" y="8" width={width - 16} height={height - 16} rx="6" fill="none" stroke="var(--color-washi, #efe6d3)" strokeWidth="4" />
        {glyphs.map((g, i) => (
          <text
            key={i}
            x={g.x}
            y={g.y}
            transform={g.rotate ? `rotate(${g.rotate} ${g.x} ${g.y})` : undefined}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={FONT_SIZE}
            fontFamily="'Yuji Syuku', 'Noto Serif JP', serif"
            fill="var(--color-washi, #efe6d3)"
          >
            {g.ch}
          </text>
        ))}
      </g>
    </svg>
  );
}

/** "Vinzurī", for a caption next to the seal. */
export const HANKO_READING = SEAL_READING;
