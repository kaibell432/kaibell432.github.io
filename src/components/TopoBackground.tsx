/**
 * Decorative topographic contour map, generated once at module load.
 * Each "hill" is a stack of closed, wobbly rings drawn as smooth
 * Catmull-Rom curves.
 */
import { usePrefersReducedMotion } from '../hooks';
import { cn } from './ui';

export type Point = [number, number];

export type Hill = {
  cx: number;
  cy: number;
  radius: number;
  levels: number;
  seed: number;
};

/** The SVG's coordinate space; it is laid out with `xMidYMid slice` over its box. */
export const TOPO_VIEW = { w: 1200, h: 800 };

/** Terrain sets. Each band picks one so the contours differ section to section. */
const TERRAIN: Record<string, Hill[]> = {
  hero: [
    { cx: 1010, cy: 330, radius: 620, levels: 17, seed: 1.3 },
    { cx: 80, cy: 820, radius: 440, levels: 11, seed: 4.1 },
    { cx: 470, cy: -60, radius: 240, levels: 6, seed: 2.6 },
  ],
  about: [{ cx: 1180, cy: 120, radius: 520, levels: 13, seed: 3.2 }],
  record: [
    { cx: -60, cy: 520, radius: 560, levels: 14, seed: 5.4 },
    { cx: 1150, cy: 60, radius: 260, levels: 7, seed: 0.7 },
  ],
  contact: [
    { cx: 920, cy: 560, radius: 600, levels: 16, seed: 2.2 },
    { cx: 150, cy: 60, radius: 300, levels: 8, seed: 6.1 },
  ],
};

/** A point on contour `level` of `hill` at angle `a` (radians; π/2 points down the page). */
export function ringPoint(hill: Hill, level: number, a: number): Point {
  const t = (level + 1) / hill.levels;
  const r0 = hill.radius * t;
  // Inner rings drift so the summit sits off-centre, like real terrain.
  const cx = hill.cx - (1 - t) * 60;
  const cy = hill.cy + (1 - t) * 30;
  const wobble =
    1 +
    0.11 * Math.sin(3 * a + hill.seed + level * 0.21) +
    0.06 * Math.sin(5 * a + hill.seed * 1.7 - level * 0.33) +
    0.04 * Math.sin(2 * a + hill.seed * 0.6 + level * 0.12);
  return [cx + r0 * wobble * Math.cos(a), cy + r0 * wobble * 0.8 * Math.sin(a)];
}

/** Where the rings converge: the hill's highest point. */
export function summit(hill: Hill): Point {
  return [hill.cx - 60, hill.cy + 30];
}

export function ring(hill: Hill, level: number): string {
  const steps = 72;
  const pts: Point[] = [];
  for (let i = 0; i < steps; i++) pts.push(ringPoint(hill, level, (i / steps) * Math.PI * 2));

  const f = (p: Point) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  let d = `M${f(pts[0]!)}`;
  for (let i = 0; i < steps; i++) {
    const p0 = pts[(i - 1 + steps) % steps]!;
    const p1 = pts[i]!;
    const p2 = pts[(i + 1) % steps]!;
    const p3 = pts[(i + 2) % steps]!;
    const c1: Point = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Point = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f(c1)} ${f(c2)} ${f(p2)}`;
  }
  return `${d}Z`;
}

const SETS = Object.fromEntries(
  Object.entries(TERRAIN).map(([name, hills]) => [
    name,
    hills.flatMap((hill, h) =>
      Array.from({ length: hill.levels }, (_, level) => ({
        key: `${h}-${level}`,
        d: ring(hill, level),
        index: (hill.levels - level) % 5 === 0,
        /** Outer rings sit on the far layer, inner rings on the near one, for parallax. */
        near: level < hill.levels * 0.55,
      })),
    ),
  ]),
);

/**
 * The contour map, etched in the band's line colour: grey on the chassis, ink on
 * bone. Index contours (every fifth) are heavier, as on a survey sheet. With
 * `parallax`, the inner and outer rings move apart as `--p` (0 to 1) rises.
 */
export function TopoBackground({
  terrain = 'hero',
  tone = 'chassis',
  parallax = false,
  className,
}: {
  terrain?: keyof typeof TERRAIN;
  tone?: 'chassis' | 'bone';
  parallax?: boolean;
  className?: string;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const contours = SETS[terrain]!;
  const stroke = tone === 'chassis' ? 'var(--color-on-chassis)' : 'var(--color-ink)';
  const layer = (near: boolean) => (
    <g fill="none" stroke={stroke}>
      {contours
        .filter((c) => c.near === near)
        .map((c) => (
          <path
            key={c.key}
            d={c.d}
            strokeOpacity={c.index ? (tone === 'chassis' ? 0.2 : 0.22) : tone === 'chassis' ? 0.09 : 0.11}
            strokeWidth={c.index ? 1.4 : 1}
            vectorEffect="non-scaling-stroke"
          />
        ))}
    </g>
  );
  if (parallax) {
    return (
      <>
        {[false, true].map((near) => (
          <svg
            key={String(near)}
            aria-hidden
            className={cn('deco pointer-events-none absolute inset-0 size-full motion-reduce:transform-none', className)}
            viewBox="0 0 1200 800"
            preserveAspectRatio="xMidYMid slice"
            style={
              reducedMotion
                ? undefined
                : {
                    transform: `translate3d(0, calc(var(--p, 0) * ${near ? -90 : -30}px), 0)`,
                    willChange: 'transform',
                  }
            }
          >
            {layer(near)}
          </svg>
        ))}
      </>
    );
  }
  return (
    <svg
      aria-hidden
      className={cn('deco pointer-events-none absolute inset-0 size-full', className)}
      viewBox="0 0 1200 800"
      preserveAspectRatio="xMidYMid slice"
    >
      {layer(false)}
      {layer(true)}
    </svg>
  );
}
