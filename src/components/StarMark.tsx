import type { CSSProperties } from 'react';
import { cn } from './ui';

/**
 * Kai's mark: a four-point star whose lower ray runs on as a long tail. It is the
 * only red on the page. It marks the globe's fix on DC, heads the brand, and signs
 * off the contact band. `tail` sets the lower ray's length in units of the star's
 * width (1 is the plain star); the tail is drawn as its own path so it can draw in.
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
  // Star body in a 100-wide box centred on (50, 50); the tail continues from (50, 50) down.
  const h = 50 + 50 * Math.max(tail, 1) * 2 - 50;
  const body =
    'M50 0 C53 30 56 44 100 50 C56 56 53 70 50 100 C47 70 44 56 0 50 C44 44 47 30 50 0Z';
  return (
    <svg
      aria-hidden
      viewBox={`0 0 100 ${h}`}
      className={cn('block overflow-visible text-star', className)}
      style={style}
      preserveAspectRatio="xMidYMin meet"
    >
      <path d={body} fill="currentColor" className="star-body" />
      {tail > 1 ? (
        <path
          d={`M46.6 72 C48.2 ${h * 0.55} 49.2 ${h * 0.82} 50 ${h} C50.8 ${h * 0.82} 51.8 ${h * 0.55} 53.4 72Z`}
          fill="currentColor"
          className={drawTail ? 'star-tail' : undefined}
        />
      ) : null}
    </svg>
  );
}
