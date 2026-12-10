import { useId, type CSSProperties } from 'react';
import { geoOrthographic, geoPath } from 'd3-geo';
import { fixes } from '../content';
import { BORDER_SHAPE, COAST_SHAPE, DESCENT_ZOOM, GLOBE_SPHERE, LAND_SHAPE, POTOMAC } from './fixGeo';
import { StarMark } from './StarMark';
import { cn } from './ui';

/**
 * The local chart: the globe, magnified. Kai's three fixes (DC, Falls Church,
 * Charlottesville) at a scale the globe's dots cannot reach, drawn in the globe's
 * own language: the sphere's black, land as the same grey dot matrix (real
 * boundaries, from fixGeo.ts), water as the absence of dots. For legibility the
 * coast and rivers are drawn crisp in grey and the land is faintly tinted; on top
 * sit dashed state lines and Kai's route along US 29 and I-66 in the signal, like
 * the reticle's arc. It is centred on
 * the DC fix, so when the hero's descent dissolves the globe into it the red star
 * stays where it is.
 *
 * It is drawn on the same sphere as the globe: an orthographic projection (d3-geo)
 * looking straight down on DC with north up, which is what cobe's last frame is.
 * The globe's final frame puts DC at the centre of a sphere GLOBE_RADIUS across
 * (in chart units); the chart is that same view magnified, so it shares the
 * globe's centre, orientation and curvature, with only the scale differing
 * (the globe's dots cannot resolve fixes this close together).
 */

const [LAT0, LON0] = fixes[0]!.location;
const VIEW = 324;
/** The globe's sphere at the end of the descent, in chart units: cobe's 0.8 of the half-width, times its final scale. */
const GLOBE_RADIUS = GLOBE_SPHERE * (1 + DESCENT_ZOOM) * (VIEW / 2);
/** How much more the chart magnifies than the globe's last frame. Sets the chart's reach: about 1.63 degrees (180 km) from DC to its edge. */
const MAGNIFY = 10;
const SCALE = GLOBE_RADIUS * MAGNIFY;

const projection = geoOrthographic().rotate([-LON0, -LAT0]).translate([VIEW / 2, VIEW / 2]).scale(SCALE);
const toPath = geoPath(projection).digits(1);

/** Latitude and longitude to chart units (0 to VIEW, north up). */
const project = ([lat, lon]: [number, number]): [number, number] => projection([lon, lat])!;

const POINTS = fixes.map((f) => project(f.location));
const LAND_D = toPath(LAND_SHAPE) ?? '';
const COAST_D = toPath(COAST_SHAPE) ?? '';
const BORDER_D = toPath(BORDER_SHAPE) ?? '';
// Upstream of tidewater only: the Maryland-Virginia lines out on the Delmarva peninsula are dry land.
const RIVER = toPath({ type: 'MultiLineString', coordinates: POTOMAC.filter((l) => l[0]![0] < -76.5) }) ?? '';

/**
 * Kai's route by road, from Charlottesville up US 29 to Gainesville, then east on
 * I-66 through Falls Church into DC. Waypoints are approximate (towns on the road).
 */
const US29: [number, number][] = [
  [-78.508, 38.034], [-78.48, 38.06], [-78.37, 38.23], [-78.26, 38.38], [-78.0, 38.47],
  [-77.81, 38.53], [-77.8, 38.71], [-77.61, 38.8],
];
const I66: [number, number][] = [
  [-77.61, 38.8], [-77.43, 38.84], [-77.3, 38.87], [-77.1711, 38.8823], [-77.06, 38.893], [-77.0369, 38.9072],
];
const ROUTE = toPath({ type: 'LineString', coordinates: [...US29, ...I66.slice(1)] }) ?? '';

/** Only two place names: enough to say where this is without crowding a small sheet. */
const PLACES: { text: string; at: [number, number] }[] = [
  { text: 'Virginia', at: [37.72, -77.75] },
  { text: 'Maryland', at: [39.42, -77.12] },
];
const pct = ([x, y]: [number, number]): CSSProperties => ({ left: `${(x / VIEW) * 100}%`, top: `${(y / VIEW) * 100}%` });

/** Where each label sits against its point, so DC and Falls Church never collide. */
const LABEL: Record<string, string> = {
  base: 'left-2.5 -top-1 -translate-y-full',
  // Left of the point on wide sheets; under it below sm, where the plate would otherwise run out past the chart's edge.
  ei: 'right-2.5 top-1.5 text-right max-sm:top-2.5 max-sm:right-auto max-sm:left-0 max-sm:-translate-x-1/2 max-sm:text-center',
  uva: 'left-3 -translate-y-1/2',
};
const SHORT: Record<string, string> = { base: 'DC', ei: 'Falls Church', uva: 'Charlottesville' };

/** 50 km in chart units, for the scale bar: the projection's scale is per radian of arc at the centre (mean Earth radius 6371 km). */
const KM50 = (50 / 6371) * SCALE;

export function FixChart({ className }: { className?: string }) {
  const sheet = useId();
  return (
    <figure className={cn('fix-chart relative aspect-square', className)}>
      <figcaption className="sr-only">
        Kai’s fixes:{' '}
        {fixes.map((f) => `${f.label}, ${f.place}`).join('; ')}.
      </figcaption>
      <svg aria-hidden viewBox={`0 0 ${VIEW} ${VIEW}`} className="absolute inset-0 size-full overflow-visible">
        <defs>
          <clipPath id={sheet}>
            <circle cx={VIEW / 2} cy={VIEW / 2} r={VIEW / 2} />
          </clipPath>
          {/* The globe's dot matrix: staggered rows, like cobe's land dots up close. */}
          <pattern id={`${sheet}-dots`} width="5.6" height="9.7" patternUnits="userSpaceOnUse">
            <circle cx="1.4" cy="2.4" r="1.05" fill="var(--color-bone)" />
            <circle cx="4.2" cy="7.25" r="1.05" fill="var(--color-bone)" />
          </pattern>
          {/* The sphere's limb: darker toward the edge, as the globe falls away. */}
          <radialGradient id={`${sheet}-limb`}>
            <stop offset="0.62" stopColor="oklch(0% 0 0)" stopOpacity="0" />
            <stop offset="1" stopColor="oklch(0% 0 0)" stopOpacity="0.55" />
          </radialGradient>
        </defs>
        {/* The sphere's black; water is where there are no dots. */}
        <circle cx={VIEW / 2} cy={VIEW / 2} r={VIEW / 2} fill="var(--color-globe-sphere)" />
        <g clipPath={`url(#${CSS.escape(sheet)})`}>
          {/*
            Land, legibly: a faint grey tint so land reads as an area, the globe's dots dimmed
            to texture, and a crisp grey coastline (only the edges one state uses, so the
            borders between states are not outlined as coast).
          */}
          <path d={LAND_D} fill="var(--color-bone)" fillOpacity="0.06" />
          <path d={LAND_D} fill={`url(#${CSS.escape(sheet)}-dots)`} fillOpacity="0.32" />
          <path d={COAST_D} fill="none" stroke="var(--color-bone)" strokeOpacity="0.7" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round" />
          {/* State lines: each border once. */}
          <path d={BORDER_D} fill="none" stroke="var(--color-on-chassis)" strokeOpacity="0.5" strokeWidth="0.7" strokeDasharray="3 2" />
          {/* The river: a channel cut through the dots, in the sphere's black. */}
          <path d={RIVER} fill="none" stroke="var(--color-bone)" strokeOpacity="0.7" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round" />
          <path d={RIVER} fill="none" stroke="var(--color-globe-sphere)" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
          {/* The road under the route: a gap in the dots too, so the route reads clearly. */}
          <path d={ROUTE} fill="none" stroke="var(--color-globe-sphere)" strokeWidth="4.4" strokeLinejoin="round" strokeLinecap="round" />
          <path
            className="fix-route"
            d={ROUTE}
            pathLength={1}
            fill="none"
            stroke="var(--color-signal-hi)"
            strokeWidth="1.8"
            strokeLinejoin="round"
            strokeDasharray="1"
          />
          {POINTS.slice(1).map(([x, y], i) => (
            <rect key={i} x={x - 2.75} y={y - 2.75} width="5.5" height="5.5" fill="var(--color-chassis)" stroke="var(--color-on-chassis)" strokeWidth="1.1" />
          ))}
        </g>
        <circle cx={VIEW / 2} cy={VIEW / 2} r={VIEW / 2} fill={`url(#${CSS.escape(sheet)}-limb)`} />
        {/* A 50 km bar, inside the sheet's lower edge. */}
        <g stroke="var(--color-on-chassis)" strokeOpacity="0.7" strokeWidth="1">
          <line x1={VIEW / 2 - KM50 / 2} x2={VIEW / 2 + KM50 / 2} y1={VIEW - 26} y2={VIEW - 26} />
          <line x1={VIEW / 2 - KM50 / 2} x2={VIEW / 2 - KM50 / 2} y1={VIEW - 29} y2={VIEW - 23} />
          <line x1={VIEW / 2 + KM50 / 2} x2={VIEW / 2 + KM50 / 2} y1={VIEW - 29} y2={VIEW - 23} />
        </g>
        <text x={VIEW / 2} y={VIEW - 13} textAnchor="middle" fontSize="7.5" fill="var(--color-on-chassis-muted)" className="font-mono">
          50 KM
        </text>
      </svg>

      {/* Place and road labels, in HTML so they stay legible at any size the sheet is drawn. */}
      {PLACES.map((pl) => (
        <span
          key={pl.text}
          aria-hidden
          className="chart-label absolute -translate-x-1/2 -translate-y-1/2 stamp whitespace-nowrap text-on-chassis-subtle"
          style={pct(project(pl.at))}
        >
          {pl.text}
        </span>
      ))}

      {/* Fix labels on plates (like the globe's), in HTML so they stay legible at any size the sheet is drawn. */}
      {fixes.map((f, i) => (
        <div key={f.key} aria-hidden className="absolute size-0" style={pct(POINTS[i]!)}>
          <div className={cn('chart-tag map-tag absolute w-max stamp leading-tight', LABEL[f.key])}>
            <span className={cn('block', i === 0 ? 'text-star' : 'text-on-chassis')}>
              {String(i + 1).padStart(2, '0')} {SHORT[f.key]}
            </span>
          </div>
        </div>
      ))}

      {/* The chart's own star on DC, its tail's tip on the fix (hidden when the globe's star is standing over it). */}
      <div aria-hidden className="chart-star absolute size-0" style={pct(POINTS[0]!)}>
        <StarMark tail={3} className="absolute bottom-0 -left-[8px] w-[16px]" />
      </div>
    </figure>
  );
}
