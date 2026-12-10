import { Suspense, useMemo, type CSSProperties } from 'react';
import { GrainyPulsingBorder } from './shaders/lazy';
import { usePrefersReducedMotion } from '../hooks';
import { cn } from './ui';
import { token, toHex, useShaderGate } from './shaders/gate';
import { themeHex } from '../themeColors';

/*
 * Geometry. Hero.tsx makes this element square and 2.24x the porthole
 * (-inset-[62%]). The globe's disc is 0.8 of the porthole, so its edge is at a
 * radius of 0.8 / 2 / 2.24 = 0.179 of this element's width (35.7% in
 * closest-side radial terms).
 *
 * The shader box is the middle 60% of this element. PulsingBorder with
 * roundness 1 and a square aspect draws a circle of radius 0.5 * scale of its
 * box, so SCALE = 0.179 / 0.6 / 0.5 puts the line exactly on the globe's edge.
 * Its glow spreads to both sides of that line: the inner half is hidden behind
 * the globe, the outer half rises off the rim.
 */
const BOX = 0.6;
const SCALE = (0.8 / 2 / 2.24 / BOX) * 2;

/** The no-WebGL light: a thin ultramarine line on the horizon with a faint red haze above it. */
const FALLBACK = [
  'radial-gradient(circle closest-side in oklch, transparent 35%, var(--color-signal-ink) 35.8%, var(--color-signal) 36.6%, transparent 38.5%)',
  'radial-gradient(circle closest-side in oklch, transparent 36%, color-mix(in oklch, var(--color-star) 18%, transparent) 40%, color-mix(in oklch, var(--color-star) 7%, transparent) 45%, transparent 50%)',
].join(', ');

/**
 * The hero's light: an aurora seen low across the planet's edge from orbit, made
 * with Paper's PulsingBorder as a circle on the globe's rim. Its spots of colour
 * drift around the edge (so the light gathers on parts of the rim and moves, rather
 * than making an even ring), and its smoke throws faint wisps up off it. The
 * settings start from Paper's own "Northern lights" preset, with a thinner line,
 * a little more intensity and bloom, film grain written into the same shader
 * (GrainyPulsingBorder; `grain` sets its strength), and the brand colours: ultramarine and the
 * brighter signal blue, with the star's red as one spot colour in five, so it flickers through as an accent.
 *
 * Paper runs the motion on its own clock and pauses it off screen and in hidden
 * tabs; with reduced motion the speed is 0, so it holds one frame. During the
 * descent it fades out with the globe (.porthole .sun-glow in index.css, on the
 * same --fade phase), so the two leave together.
 */
export function SunGlow({ className }: { className?: string }) {
  const [ref, state] = useShaderGate<HTMLDivElement>();
  const still = usePrefersReducedMotion();

  const colors = useMemo(() => {
    if (state !== 'live') return null;
    const signal = toHex(token.signal());
    const hi = themeHex('--color-signal-hi', '#2a3cff');
    // Five colours, one of them red: the red shows in a fifth of the spots, an accent in the blue.
    return [signal, hi, signal, toHex(token.star()), hi];
  }, [state]);

  return (
    <div
      ref={ref}
      aria-hidden
      className={cn('sun-glow pointer-events-none', className)}
      style={state === 'off' ? ({ backgroundImage: FALLBACK, opacity: 0.9, '--glow-base': 0.9 } as CSSProperties) : undefined}
    >
      {colors ? (
        <div
          className="absolute top-1/2 left-1/2 aspect-square -translate-x-1/2 -translate-y-1/2"
          style={{ width: `${BOX * 100}%` }}
        >
          <Suspense fallback={null}>
            <GrainyPulsingBorder
              className="size-full"
              colors={colors}
              colorBack="#00000000"
              speed={still ? 0 : 0.18}
              frame={0}
              scale={SCALE}
              roundness={1}
              aspectRatio="square"
              thickness={0.2}
              softness={1}
              intensity={0.2}
              bloom={0.3}
              spots={4}
              spotSize={0.25}
              pulse={0}
              smoke={0.32}
              smokeSize={0.5}
              grain={0.45}
              minPixelRatio={1}
              maxPixelCount={2_500_000}
            />
          </Suspense>
        </div>
      ) : null}
    </div>
  );
}
