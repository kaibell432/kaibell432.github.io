import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { projects } from '../content';
import { StationMark } from './StationMark';
import { MAIN_HILL, ringPoint, setHeroView, sliceView, summit, useHeroView, viewAt, type Point } from './TopoBackground';
import { cn } from './ui';

/**
 * The hero's survey traverse: the route up the hero's main hill, laid across the
 * stage under the headline. Every project is a station on one dashed line; the
 * oldest sits far down the western slope and the route switchbacks east across the
 * contours to the newest at the summit, so reading left to right reads the climb.
 * Each station links down to its data sheet.
 *
 * From 1024px (the `route` breakpoint) the stations are plotted on the topography itself: each is a point on
 * one of the hill's contour rings (or its summit), mapped through the hero's shared
 * terrain view (`useFitHeroView`), the same one its TopoBackground draws, so the route
 * sits exactly on the terrain at any viewport size. Labels alternate above and below
 * the line, on the outside of each switchback. Below the breakpoint the same list
 * runs down a vertical dashed line, newest at the top.
 */

/**
 * The climb, oldest first: contour level and angle (degrees, 90 = straight down
 * the page, 180 = due west) for each station; the last is the summit. The stations
 * are evenly spaced west to east and alternate high and low, so the route zigzags.
 */
const CLIMB: (readonly [level: number, deg: number] | 'summit')[] = [
  [13, 174],
  [12, 160],
  [7, 171],
  [4, 143],
  'summit',
];

/** The stations in terrain units, oldest first. */
const CLIMB_POINTS: Point[] = CLIMB.map((c) =>
  c === 'summit' ? summit(MAIN_HILL) : ringPoint(MAIN_HILL, c[0], (c[1] * Math.PI) / 180),
);
const xs = CLIMB_POINTS.map((p) => p[0]);
const ys = CLIMB_POINTS.map((p) => p[1]);
const ROUTE = {
  left: Math.min(...xs),
  right: Math.max(...xs),
  top: Math.min(...ys),
  bottom: Math.max(...ys),
};

/** Labels go above the stations that sit high on the zigzag (and the summit), below the low ones. */
const SIDES: ('above' | 'below')[] = CLIMB_POINTS.map((p, c) => {
  const near = [CLIMB_POINTS[c - 1], CLIMB_POINTS[c + 1]].filter(Boolean) as Point[];
  return p[1] <= Math.min(...near.map((q) => q[1])) ? 'above' : 'below';
});

/** Room a station needs above and below its centre: half the mark, a gap and a two-line label. */
const ROOM_Y = 96;
/** Room either side of the route for a centred label (half a 12rem label plus a margin). */
const ROOM_X = 112;
/** Labels keep this far inside the hero's edges. */
const EDGE = 12;

/**
 * The hero's terrain view for a band of `w`×`h` whose stage runs from `top` to
 * `bottom` (px from the band's top). The scale is the one that covers the band
 * (as `xMidYMid slice` would), capped so the route and its labels fit the stage's
 * height and the band's width; the view is then placed so the route sits centred
 * in the stage. The backdrop, the traverse and About's seam all draw this view.
 */
export function fitHeroView(w: number, h: number, top: number, bottom: number) {
  const cover = w / sliceView(w, h).w;
  const fitY = (bottom - top - 2 * ROOM_Y) / (ROUTE.bottom - ROUTE.top);
  const fitX = (w - 2 * ROOM_X) / (ROUTE.right - ROUTE.left);
  const s = Math.max(0.2, Math.min(cover, fitY, fitX));
  const routeMidX = (ROUTE.left + ROUTE.right) / 2;
  const routeMidY = (ROUTE.top + ROUTE.bottom) / 2;
  const view = viewAt(w, h, s, routeMidY - (top + bottom) / 2 / s);
  return { ...view, x: routeMidX - w / (2 * s) };
}

/**
 * Keeps the shared hero view in step with the hero band: fitted to the route's stage
 * from the `route` breakpoint, where the stations sit on the terrain, plain slice below it.
 */
export function useFitHeroView(bandRef: RefObject<HTMLElement | null>, stageRef: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const band = bandRef.current;
    const stage = stageRef.current;
    if (!band || !stage) return;
    const wide = window.matchMedia('(width >= 64rem)');
    const update = () => {
      const b = band.getBoundingClientRect();
      const st = stage.getBoundingClientRect();
      setHeroView(
        wide.matches ? fitHeroView(b.width, b.height, st.top - b.top, st.bottom - b.top) : sliceView(b.width, b.height),
      );
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(band);
    observer.observe(stage);
    wide.addEventListener('change', update);
    return () => {
      observer.disconnect();
      wide.removeEventListener('change', update);
    };
  }, [bandRef, stageRef]);
}

/** Projects are listed newest first; climb index 0 is the oldest. */
const climbIndex = (i: number) => projects.length - 1 - i;

/** Load-in timing, west to east: each leg draws, then the station it reaches appears. */
const LEG_MS = 380;
const START_MS = 420;
const stationDelay = (climb: number) => START_MS + climb * LEG_MS;

type Plotted = { x: number; y: number; side: 'above' | 'below'; shift: number };

/** Station positions in the list's own pixel space, re-measured whenever the hero resizes. */
function usePlot() {
  const ref = useRef<HTMLOListElement>(null);
  const view = useHeroView();
  const [plot, setPlot] = useState<{ points: Plotted[]; w: number; h: number } | null>(null);

  useLayoutEffect(() => {
    const list = ref.current;
    const band = list?.closest('section');
    if (!list || !band || !view) return;

    const measure = () => {
      const b = band.getBoundingClientRect();
      const l = list.getBoundingClientRect();
      // The hero's TopoBackground shows `view` across the band; map terrain units into the list's pixels.
      const s = b.width / view.w;
      const toList = ([x, y]: Point) => ({ x: (x - view.x) * s - (l.left - b.left), y: (y - view.y) * s - (l.top - b.top) });
      // Each label is centred on its station, then nudged so it stays inside the hero.
      const widths = [...list.querySelectorAll<HTMLElement>('[data-station-label]')].map((el) => el.offsetWidth);
      const points = projects.map((_, i) => {
        const c = climbIndex(i);
        const at = toList(CLIMB_POINTS[c]!);
        const half = (widths[i] ?? 0) / 2;
        const bandX = at.x + (l.left - b.left);
        const lo = EDGE + half;
        const hi = b.width - EDGE - half;
        const shift = Math.min(hi, Math.max(lo, bandX)) - bandX;
        return { ...at, side: SIDES[c]!, shift };
      });
      setPlot({ points, w: l.width, h: l.height });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(band);
    observer.observe(list);
    return () => observer.disconnect();
  }, [view]);

  return [ref, plot] as const;
}

export function Traverse() {
  const [active, setActive] = useState<number | null>(null);
  const uid = useId().replace(/:/g, '');
  const [listRef, plot] = usePlot();

  // Legs in climb order: leg c runs from climb station c up to c + 1.
  const byClimb = plot ? projects.map((_, c) => plot.points[climbIndex(c)]!) : [];
  const legs = byClimb.slice(1).map((to, c) => ({ from: byClimb[c]!, to, c }));
  const activeClimb = active === null ? null : climbIndex(active);

  return (
    <nav aria-label="Projects" className="relative mx-auto w-full max-w-sm route:absolute route:inset-0 route:max-w-none">
      <ol ref={listRef} className="relative space-y-5 route:size-full route:space-y-0">
        {/* Below route: the route runs straight up the list, drawing from the oldest station. */}
        <span
          aria-hidden
          className="climb-draw absolute top-3 bottom-3 left-[10px] border-l border-dashed border-on-main/35 route:hidden"
          style={{ '--climb-delay': `${START_MS}ms`, '--climb-ms': `${LEG_MS * (projects.length - 1)}ms` } as CSSProperties}
        />

        {/* route: the route on the terrain. Legs are dashed; each draws toward the summit through a solid mask. */}
        {plot ? (
          <svg
            aria-hidden
            viewBox={`0 0 ${plot.w} ${plot.h}`}
            className="pointer-events-none absolute inset-0 hidden size-full overflow-visible route:block"
          >
            <defs>
              {legs.map(({ from, to, c }) => (
                <mask key={c} id={`${uid}-leg-${c}`} maskUnits="userSpaceOnUse">
                  <line
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke="#fff"
                    strokeWidth="8"
                    pathLength={1}
                    className="leg-draw"
                    style={{ '--leg-delay': `${stationDelay(c) + 120}ms`, '--leg-ms': `${LEG_MS}ms` } as CSSProperties}
                  />
                </mask>
              ))}
            </defs>
            {legs.map(({ from, to, c }) => {
              const lit = activeClimb === c + 1;
              return (
                <line
                  key={c}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  mask={`url(#${uid}-leg-${c})`}
                  strokeDasharray="5 6"
                  style={{ '--leg-delay': `${stationDelay(c) + 120}ms` } as CSSProperties}
                  className={cn(
                    'leg-pen transition-[stroke,stroke-width,stroke-opacity] duration-200',
                    lit ? 'stroke-accent' : 'stroke-on-main',
                  )}
                  strokeOpacity={lit ? 1 : 0.5}
                  strokeWidth={lit ? 2 : 1.25}
                />
              );
            })}
          </svg>
        ) : null}

        {projects.map((p, i) => {
          const at = plot?.points[i];
          const above = at?.side === 'above';
          const signal = p.kind === 'work';
          const delay = stationDelay(climbIndex(i));
          return (
            <li
              key={p.id}
              style={
                {
                  '--x': at ? `${at.x}px` : undefined,
                  '--y': at ? `${at.y}px` : undefined,
                  '--shift': at ? `${at.shift}px` : undefined,
                  '--reveal-delay': `${delay}ms`,
                } as CSSProperties
              }
              className="hero-in relative route:absolute route:top-(--y) route:left-(--x)"
            >
              <a
                href={`#project-${p.id}`}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                className="group flex items-start gap-3 rounded-md text-on-main route:block route:focus-visible:outline-none"
              >
                {/* route: the mark is centred on the station; the label sits 21px (half the mark plus a 10px gap) above or below it, nudged inside the hero. */}
                <StationMark signal={signal} active={active === i} className="pen-mark relative route:absolute route:-top-[11px] route:-left-[11px]" />
                <span
                  data-station-label
                  className={cn(
                    'min-w-0 pt-px route:absolute route:left-(--shift) route:w-max route:max-w-48 route:-translate-x-1/2 route:rounded-md route:pt-0 route:text-center route:outline-offset-4 route:group-focus-visible:outline-2 route:group-focus-visible:outline-accent',
                    above ? 'route:bottom-[21px]' : 'route:top-[21px]',
                  )}
                >
                  <span className="block text-body leading-snug font-semibold text-balance font-stretch-semi-expanded decoration-accent decoration-2 underline-offset-4 group-hover:underline">
                    {p.title}
                  </span>
                  <span className={cn('mt-1 block text-small route:whitespace-nowrap', signal ? 'text-accent-glow' : 'text-on-main-subtle')}>
                    {p.context}
                  </span>
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
