import { useEffect, useRef, type MutableRefObject } from 'react';
import createGlobe, { type COBEOptions } from 'cobe';
import { fixes, profile } from '../content';
import { StarMark } from './StarMark';
import { cn } from './ui';
import { getGlobeGpuTier } from './shaders/gate';
import { themeRgb } from '../themeColors';
import { DESCENT_ZOOM, GLOBE_SPHERE } from './fixGeo';

/** The home fix as a chart reads it, e.g. 38.91° N 77.04° W. */
const HOME_COORDS = (() => {
  const [lat, lon] = fixes[0].location;
  return `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? 'N' : 'S'} ${Math.abs(lon).toFixed(2)}° ${lon >= 0 ? 'E' : 'W'}`;
})();

/**
 * The hero's globe (cobe, WebGL). It spins in and settles on DC, where Kai's red
 * star stands on the fix (placed by projecting the point here, with cobe's own maths),
 * the tip of its tail on the point. Dragging spins it; on release it drifts back. `descent` (0 to 1, from the
 * hero's scroll) zooms in on the fix, where the hero dissolves the globe into the
 * local chart (the fixes are too close together for the globe's dots to resolve).
 * Frames render only while something moves, and never while it is off screen.
 */

const RAD = Math.PI / 180;
/** cobe's rotation that faces a location: phi from longitude, theta from latitude. */
const facing = ([lat, lon]: [number, number]) => ({ phi: Math.PI - (lon * RAD - Math.PI / 2), theta: lat * RAD });

const HOME = fixes[0]!.location;
const TARGET = facing(HOME);

/** cobe's marker elevation: the star's point stands this far above the sphere (in sphere radii of 0.8). */
const ELEVATION = 0.01;

/**
 * The DC fix as cobe positions its markers (its `K` and `re` in cobe@2.1.0's dist): a unit
 * vector from latitude and longitude, x = -cos(lat)cos(lon - pi), y = sin(lat),
 * z = cos(lat)sin(lon - pi), pushed out to the marker's radius.
 */
const HOME_VEC = (() => {
  const lat = HOME[0] * RAD;
  const lon = HOME[1] * RAD - Math.PI;
  const r = GLOBE_SPHERE + ELEVATION;
  return [-Math.cos(lat) * Math.cos(lon) * r, Math.sin(lat) * r, Math.cos(lat) * Math.sin(lon) * r] as const;
})();

/**
 * Where cobe would put the DC fix on the canvas, as fractions of its width and height
 * (0 to 1, y down), and whether it faces us. This is cobe's marker projection with its
 * flatten and offset options at their defaults, for a square canvas: rotate by phi about
 * the vertical (`$`), tip by theta about the horizontal, and scale about the centre
 * (`te` is just `scale` when the canvas is square).
 */
function projectHome(phi: number, theta: number, scale: number) {
  const [vx, vy, vz] = HOME_VEC;
  const cp = Math.cos(phi);
  const sp = Math.sin(phi);
  const x = cp * vx + sp * vz;
  const z = cp * vz - sp * vx;
  const ct = Math.cos(theta);
  const st = Math.sin(theta);
  const y = ct * vy - st * z;
  const depth = st * vy + ct * z;
  return {
    x: (x * scale + 1) / 2,
    y: (-y * scale + 1) / 2,
    // On the near side, or past the sphere's outline (then it shows beside the disc, not behind it).
    visible: depth >= 0 || Math.hypot(x, y) >= GLOBE_SPHERE,
  };
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 4);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function Globe({
  descent,
  near,
  onError,
  className,
}: {
  /** Scroll progress of the descent, 0 to 1, from the pinned hero (lg and up); read every frame. */
  descent?: MutableRefObject<number>;
  /** The same, below lg, from the porthole's own passage through the viewport. */
  near?: MutableRefObject<number>;
  /** Called if WebGL is unavailable, so the hero can show the local chart instead. */
  onError?: () => void;
  className?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const starRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const star = starRef.current;
    if (!wrap || !canvas || !star) return;

    const tier = getGlobeGpuTier();
    if (tier === 'off') {
      onError?.();
      return;
    }

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // From lg up the pinned hero drives the descent; below it, the porthole's own scroll.
    const wide = window.matchMedia('(min-width: 64rem)');
    const dpr = tier === 'low' ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    let size = Math.round(wrap.getBoundingClientRect().width) || 480;

    const signal = themeRgb('--color-signal', [0.17, 0.17, 1]);
    // cobe lights its dots at baseColor × mapBrightness: divide the grey down so the land
    // dots come out in the same concrete grey as the local chart's.
    const BRIGHT = 5;
    const land = themeRgb('--color-bone', [0.8, 0.79, 0.77]).map((c) => c / BRIGHT) as [number, number, number];

    const base: COBEOptions = {
      width: size,
      height: size,
      devicePixelRatio: dpr,
      phi: TARGET.phi + (still ? 0 : 2.4),
      theta: TARGET.theta * 0.6,
      dark: 1,
      diffuse: 1.4,
      mapSamples: tier === 'low' ? 10000 : 20000,
      mapBrightness: BRIGHT,
      mapBaseBrightness: 0.02,
      baseColor: land,
      markerColor: signal,
      glowColor: themeRgb('--color-globe-glow', [0.06, 0.06, 0.06]),
      markerElevation: 0.01,
      scale: 1,
      context: { failIfMajorPerformanceCaveat: true },
      // No markers: the star is an HTML element, placed by projectHome().
    };

    let globe: ReturnType<typeof createGlobe>;
    try {
      globe = createGlobe(canvas, base);
    } catch {
      onError?.();
      return;
    }

    // Drag to spin; the offset decays back to zero once released.
    let drag = 0;
    let dragging = false;
    let lastX = 0;
    const down = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing';
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      drag += (e.clientX - lastX) / 140;
      lastX = e.clientX;
      wake();
    };
    const up = () => {
      dragging = false;
      canvas.style.cursor = '';
    };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);

    const start = performance.now();
    const SETTLE_MS = 2600;
    let raf = 0;
    let running = false;
    let visible = false;
    let lastD = -1;
    let starShown = false;

    // Frames run only while something moves: the spin-in, a drag and its drift back, or
    // the descent (woken by scroll). Otherwise the last frame stands and nothing repaints.
    const frame = (now: number) => {
      const t = Math.min((now - start) / SETTLE_MS, 1);
      const settle = still ? 1 : easeOut(t);
      const d = Math.min(Math.max((wide.matches ? descent : near)?.current ?? 0, 0), 1);
      const dz = easeInOut(d);
      // Centring on the fix finishes before the hero starts revealing the chart (at --p 0.42),
      // so the star is already over the chart's centre when the chart appears.
      const centre = easeInOut(Math.min(d / 0.4, 1));
      if (!dragging) drag *= 0.94;

      const phi = TARGET.phi + (1 - settle) * 2.4 + drag * (1 - centre);
      const theta = TARGET.theta * (0.6 + 0.4 * centre);
      const scale = 1 + dz * DESCENT_ZOOM;
      globe.update({ phi, theta, scale });

      // The star stands on the fix, wherever this frame put it, and hides when the fix is round the back.
      const home = projectHome(phi, theta, scale);
      star.style.left = `${home.x * 100}%`;
      star.style.top = `${home.y * 100}%`;
      if (home.visible !== starShown) {
        starShown = home.visible;
        star.style.opacity = starShown ? '1' : '0';
      }

      const changed = (!still && t < 1) || dragging || Math.abs(drag) > 0.001 || d !== lastD;
      lastD = d;
      if (visible && changed) raf = requestAnimationFrame(frame);
      else running = false;
    };

    function wake() {
      if (!visible || running) return;
      running = true;
      raf = requestAnimationFrame(frame);
    }
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const onContextLost = (e: Event) => {
      e.preventDefault();
      stop();
      onError?.();
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    frame(start);
    const io = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting && !document.hidden;
      if (visible) wake();
      else stop();
    });
    io.observe(wrap);
    const onVisibility = () => {
      visible = !document.hidden;
      if (visible) wake();
      else stop();
    };
    document.addEventListener('visibilitychange', onVisibility);
    const onScroll = () => wake();
    window.addEventListener('scroll', onScroll, { passive: true });
    canvas.addEventListener('pointerdown', wake);

    const ro = new ResizeObserver(() => {
      const next = Math.round(wrap.getBoundingClientRect().width);
      if (next && next !== size) {
        size = next;
        globe.update({ width: size, height: size });
        frame(performance.now());
      }
    });
    ro.observe(wrap);

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('scroll', onScroll);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointerdown', wake);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      globe.destroy();
    };
  }, [descent, near, onError]);

  return (
    <div ref={wrapRef} className={cn('relative aspect-square', className)}>
      <div className="descent-out size-full">
        <canvas
          ref={canvasRef}
          aria-label={`Globe centred on the ${profile.location}, where ${profile.name} is based. Drag to spin it.`}
          role="img"
          className="globe-in size-full cursor-grab touch-pan-y rounded-full"
        />
      </div>
      {/* Kai's star over the DC fix: the body blooms above it, then the tail drops onto the point. */}
      <div
        ref={starRef}
        aria-hidden
        className="pointer-events-none absolute z-10 size-0 transition-opacity duration-200"
        // Hidden until the first frame has placed it; Globe's frame() then sets left, top and opacity.
        style={{ opacity: 0 }}
      >
        <StarMark tail={3.2} drawTail className="star-fix globe-star absolute bottom-0 -left-[12px] w-[24px]" />
        {/* The star's label, on a small charcoal plate beside its body (its left side on phones, where the right runs off screen) so it reads clear of the dots; it fades
            out as the map (with its own DC label) breaks through. */}
        <span className="star-label absolute -top-[80px] left-[16px] max-sm:right-[16px] max-sm:left-auto map-tag w-max stamp leading-tight">
          <span className="block text-on-chassis">Home fix · DC</span>
          <span className="mt-0.5 block text-on-chassis-muted tabular-nums">{HOME_COORDS}</span>
        </span>
      </div>
    </div>
  );
}
