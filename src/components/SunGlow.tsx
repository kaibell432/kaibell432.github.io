import { Suspense, useMemo, type CSSProperties } from 'react';
import { GrainGradient } from './shaders/lazy';
import { usePrefersReducedMotion } from '../hooks';
import { cn } from './ui';
import { token, toHex, useShaderGate } from './shaders/gate';

/** The no-WebGL light: a soft ultramarine halo around the globe (no red, so nothing can blend violet). */
const FALLBACK =
  'radial-gradient(circle closest-side in oklch, var(--color-signal) 30%, color-mix(in oklch, var(--color-signal) 55%, transparent) 38%, transparent 46%)';

/**
 * The sphere ends in a hard cut (the shader multiplies by step(0, d) at the rim,
 * with no smoothing), which shows as an aliased edge on a transparent background.
 * EDGE_FADE masks it: a circle the height of the box (the sphere's size), solid to
 * 70% of the radius (just inside the globe's edge, so the halo is at full strength
 * where it meets the globe) and fading to nothing at 98%. One mask layer, which
 * Firefox draws fine.
 */
const EDGE_FADE = 'radial-gradient(circle closest-side, oklch(0% 0 0) 70%, transparent 98%)';

/**
 * The hero's light behind the globe: a Paper GrainGradient in its sphere shape,
 * colour moving inside a soft, grained ball on a transparent background, with Kai's
 * settings from Paper's site (on a 16:9 canvas, so the shader box keeps that shape).
 *
 * The colours are stepped: signal-hi, signal, signal-deep, dark, star-deep, star
 * (index.css :root). The shader blends neighbouring colours, and blue blended
 * straight into red turns violet, so the red is reached through a dark step
 * instead. Red is one colour in six, an accent where the light catches the ball.
 * It moves slower than Kai's Paper setting (3.4 rather than 5.03), so it reads as
 * ambient.
 *
 * Size: Hero.tsx makes this element 2.24x the porthole. The 16:9 box at 86% of
 * that is about 1.08 porthole widths tall, so the faded sphere reaches about 1.06
 * porthole widths: a halo just outside the globe (whose disc is 0.8 of it).
 *
 * Paper runs the motion and pauses it off screen and in hidden tabs; with reduced
 * motion the speed is 0. During the descent it fades out with the globe
 * (.porthole .sun-glow in index.css, on the same --fade phase).
 */
export function SunGlow({ className }: { className?: string }) {
  const [ref, state] = useShaderGate<HTMLDivElement>();
  const still = usePrefersReducedMotion();

  const colors = useMemo(
    () =>
      state === 'live'
        ? [token.signalHi(), token.signal(), token.signalDeep(), token.dark(), token.starDeep(), token.star()].map(toHex)
        : null,
    [state],
  );

  return (
    <div
      ref={ref}
      aria-hidden
      className={cn('sun-glow pointer-events-none', className)}
      style={state === 'off' ? ({ backgroundImage: FALLBACK, opacity: 0.9, '--glow-base': 0.9 } as CSSProperties) : undefined}
    >
      {colors ? (
        <div
          className="absolute top-1/2 left-1/2 aspect-video w-[86%] -translate-x-1/2 -translate-y-1/2"
          style={{ maskImage: EDGE_FADE, WebkitMaskImage: EDGE_FADE }}
        >
          <Suspense fallback={null}>
            <GrainGradient
              className="size-full"
              colors={colors}
              colorBack="#00000000"
              speed={still ? 0 : 3.4}
              frame={0}
              scale={0.98}
              shape="sphere"
              softness={0.89}
              intensity={0.16}
              noise={0.12}
              minPixelRatio={1}
              maxPixelCount={2_500_000}
            />
          </Suspense>
        </div>
      ) : null}
    </div>
  );
}
