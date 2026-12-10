import { useId, type CSSProperties } from 'react';
import { cn } from './ui';

/** The plain four-point star, in a 100-wide box centred on (50, 50). */
const STAR = 'M50 0 C53 30 56 44 100 50 C56 56 53 70 50 100 C47 70 44 56 0 50 C44 44 47 30 50 0Z';

/** Where the tailed outline is split between the body (above) and the tail (below). */
const CUT = 88;

/**
 * The tailed star as one continuous outline, drawn like pen-tool curves: three rays
 * as in the plain star, and a lower ray that narrows out of the body into a
 * 6.4-unit stem at y = 82, then tapers to a point at the bottom (y = `h`).
 *
 * Each side of the tail is two cubic segments that meet at the stem point with a
 * vertical tangent on both sides, so the edge has no corner there. The taper's
 * first control point stays on the stem's edge (x 53.2), which holds the tail at
 * full width for its first third; the second sits just off centre, so the edges
 * close in smoothly and never cross. (Pulling the control points to the centre
 * early made the tail a hairline that broke up on screen.)
 */
function tailedStar(h: number) {
  const r = (n: number) => Math.round(n * 100) / 100;
  const stemY = 82;
  const stemX = 53.2;
  const run = h - stemY;
  const c1y = stemY + run * 0.3;
  const c2y = h - run * 0.22;
  const c2x = 50.25;
  const m = (x: number) => r(100 - x); // mirror across the vertical axis
  return [
    'M50 0 C53 30 56 44 100 50',
    `C58 55 ${stemX} 66 ${stemX} ${stemY}`,
    `C${stemX} ${r(c1y)} ${c2x} ${r(c2y)} 50 ${h}`,
    `C${m(c2x)} ${r(c2y)} ${m(stemX)} ${r(c1y)} ${m(stemX)} ${stemY}`,
    `C${m(stemX)} 66 42 55 0 50 C44 44 47 30 50 0Z`,
  ].join(' ');
}

/**
 * Kai's mark: a four-point star whose lower ray runs on as a long tail. It is the
 * only red on the page. It marks the globe's fix on DC, heads the brand, and signs
 * off the contact band. `tail` sets the length in units of the star's width (1 is
 * the plain star).
 *
 * With a tail, the star and tail are one outline, so they read as a single object.
 * It is drawn twice, clipped at y = CUT: the part above is `.star-body` (which
 * blooms) and the part below is `.star-tail` (which drops in). The two clips
 * overlap by a unit, so there is no seam. The body blooms around the star's centre
 * (transform-origin 50px 50px in the view box, set in index.css).
 */
export function StarMark({
  tail = 1,
  className,
  style,
  drawTail = false,
}: {
  tail?: number;
  className?: string;
  style?: CSSProperties;
  /** Draw the tail in (CSS `star-tail` keyframes) after the star blooms. */
  drawTail?: boolean;
}) {
  const id = useId();
  const h = 100 * Math.max(tail, 1);
  const svgProps = {
    'aria-hidden': true,
    viewBox: `0 0 100 ${h}`,
    className: cn('block overflow-visible text-star', className),
    style,
    preserveAspectRatio: 'xMidYMin meet',
  } as const;

  if (tail <= 1) {
    return (
      <svg {...svgProps}>
        <path d={STAR} fill="currentColor" className="star-body" />
      </svg>
    );
  }

  const outline = tailedStar(h);
  const top = `${id}-top`;
  const bottom = `${id}-bottom`;
  return (
    <svg {...svgProps}>
      <defs>
        <clipPath id={top} clipPathUnits="userSpaceOnUse">
          <rect x={-10} y={-10} width={120} height={CUT + 10.5} />
        </clipPath>
        <clipPath id={bottom} clipPathUnits="userSpaceOnUse">
          <rect x={-10} y={CUT - 0.5} width={120} height={h - CUT + 10.5} />
        </clipPath>
      </defs>
      <g className="star-body">
        <path d={outline} fill="currentColor" clipPath={`url(#${top})`} />
      </g>
      <g className={cn('star-tail', drawTail && 'star-tail-draw')}>
        <path d={outline} fill="currentColor" clipPath={`url(#${bottom})`} />
      </g>
    </svg>
  );
}
