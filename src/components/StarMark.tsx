import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { cn } from './ui';

/** The plain four-point star, in a 100-wide box centred on (50, 50). */
const STAR = 'M50 0 C53 30 56 44 100 50 C56 56 53 70 50 100 C47 70 44 56 0 50 C44 44 47 30 50 0Z';

/** How many times finer than the screen the tailed star is drawn before the browser scales it down. */
const SUPERSAMPLE = 4;

/** Maximum width or height (in px) for the offscreen supersampled mask canvas. */
const MAX_DIM = 1400;

/**
 * The tailed star as one closed bezier path, drawn like pen-tool curves around six
 * anchors: the four tips are corner points, and the two points where the lower ray
 * becomes the tail (the waist, y 84) are smooth, with vertical handles on both
 * sides so the outline turns from ray to tail with no corner.
 *
 * The tail is a needle: an 8-unit stem that keeps its width for most of its length
 * (the first handle reaches 42% down it) and then closes into a short point (the
 * last handle sits 10% above the tip, 0.6 units in). A slow linear taper spent most
 * of its length under a pixel wide and broke up on screen.
 */
function tailedStar(h: number) {
  const r = (n: number) => Math.round(n * 100) / 100;
  const half = 4; // half the stem's width
  const waistY = 84;
  const run = h - waistY;
  const x = 50 + half;
  const holdY = waistY + run * 0.42;
  const closeY = h - run * 0.1;
  const closeX = x - 0.6;
  const m = (n: number) => r(100 - n); // mirror across the vertical axis
  return [
    'M50 0 C53 30 56 44 100 50',
    `C60 54 ${x} 63 ${x} ${waistY}`,
    `C${x} ${r(holdY)} ${r(closeX)} ${r(closeY)} 50 ${h}`,
    `C${m(closeX)} ${r(closeY)} ${m(x)} ${r(holdY)} ${m(x)} ${waistY}`,
    `C${m(x)} 63 40 54 0 50 C44 44 47 30 50 0Z`,
  ].join(' ');
}

const masks = new Map<string, string>();

/**
 * The tailed star as an alpha mask, rasterised at SUPERSAMPLE times the size it is
 * shown at. Drawn as a vector at screen size, the tail's long, slow taper covers
 * only part of each pixel and the browser rounds that coverage to a few levels, so
 * it shows as bands; drawn finer and scaled down, each screen pixel averages many
 * samples and the taper runs smooth to its point. It is a mask (the colour comes
 * from the element's background, currentColor), so the star keeps the theme's
 * colour, P3 included. Cached per tail length and pixel width.
 */
function starMask(h: number, widthPx: number) {
  const w = Math.max(16, Math.round(widthPx));
  const key = `${h}:${w}`;
  let url = masks.get(key);
  if (!url) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = Math.round((w * h) / 100);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.scale(w / 100, w / 100);
    ctx.fillStyle = '#000';
    ctx.fill(new Path2D(tailedStar(h)));
    url = canvas.toDataURL('image/png');
    masks.set(key, url);
  }
  return url;
}

/**
 * Kai's mark: a four-point star whose lower ray runs on as a long tail, in the
 * brand red. It marks the globe's fix on DC, heads the brand, and signs off the
 * contact band. `tail` sets the length in units of the star's width (1 is the
 * plain star, drawn as a vector).
 *
 * A tailed star is one element, filled with currentColor through the supersampled
 * mask, so star and tail are one piece. Its custom properties drive the motion in
 * index.css: --star-cy is the star's centre (where the bloom turns), --tail-hidden
 * the clip that shows the body alone (the tail then drops in from it).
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
  /** Bloom the star, then draw the tail in (the globe's fix). */
  drawTail?: boolean;
}) {
  const h = 100 * Math.max(tail, 1);
  const ref = useRef<HTMLSpanElement>(null);
  const [mask, setMask] = useState<string | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || tail <= 1) return;
    let mq: MediaQueryList | null = null;
    const draw = () => {
      // offsetWidth is the laid-out width, unaffected by the bloom's scale.
      const dpr = window.devicePixelRatio || 1;
      const superSample = dpr >= 2 ? 2 : SUPERSAMPLE;
      const baseW = el.offsetWidth * dpr;
      const scale = Math.min(superSample, MAX_DIM / Math.max(baseW, (baseW * h) / 100, 1));
      setMask(starMask(h, baseW * scale));
      // Redraw if the page is zoomed or moved to a screen with a different pixel density.
      mq?.removeEventListener('change', draw);
      mq = window.matchMedia(`(resolution: ${dpr}dppx)`);
      mq.addEventListener('change', draw);
    };
    draw();
    return () => mq?.removeEventListener('change', draw);
  }, [h, tail]);

  if (tail <= 1) {
    return (
      <svg aria-hidden viewBox="0 0 100 100" className={cn('block overflow-visible text-star', className)} style={style}>
        <path d={STAR} fill="currentColor" className="star-body" />
      </svg>
    );
  }

  const image = mask ? `url(${mask})` : undefined;
  return (
    <span
      ref={ref}
      aria-hidden
      className={cn('star-shape block text-star', drawTail && 'star-tail-draw', className)}
      style={
        {
          aspectRatio: `100 / ${h}`,
          backgroundColor: mask ? 'currentColor' : 'transparent',
          maskImage: image,
          WebkitMaskImage: image,
          maskSize: '100% 100%',
          WebkitMaskSize: '100% 100%',
          maskRepeat: 'no-repeat',
          WebkitMaskRepeat: 'no-repeat',
          '--star-cy': `${(50 / h) * 100}%`,
          '--tail-hidden': `${(1 - 100 / h) * 100}%`,
          ...style,
        } as CSSProperties
      }
    />
  );
}
