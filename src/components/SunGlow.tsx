import { Suspense, useMemo, type CSSProperties } from 'react';
import { GrainGradient } from './shaders/lazy';
import { usePrefersReducedMotion } from '../hooks';
import { cn } from './ui';
import { token, toHex, useShaderGate } from './shaders/gate';

/**
 * The old CSS light, used when WebGL is unavailable: an uneven glow of offset
 * ellipses, signal blue in different sizes with an ember core pushed off centre and
 * a smaller ember fleck beside it. Each layer fades to transparent on its own, so no
 * mask is needed for the edge. (No grain: the stipple was a texture image.)
 */
const FALLBACK = [
  'radial-gradient(ellipse 20% 15% at 51% 52%, var(--color-ember) 0%, color-mix(in oklab, var(--color-ember) 55%, var(--color-signal)) 50%, transparent 100%)',
  'radial-gradient(ellipse 11% 14% at 61% 43%, color-mix(in oklab, var(--color-ember) 65%, transparent), transparent)',
  'radial-gradient(ellipse 38% 27% at 44% 50%, var(--color-signal) 0%, color-mix(in oklab, var(--color-signal) 70%, transparent) 50%, transparent 100%)',
  'radial-gradient(ellipse 22% 33% at 61% 33%, color-mix(in oklab, var(--color-signal) 70%, transparent), transparent)',
  'radial-gradient(ellipse 30% 17% at 31% 62%, color-mix(in oklab, var(--color-signal) 60%, transparent), transparent)',
  'radial-gradient(ellipse 15% 20% at 24% 41%, color-mix(in oklab, var(--color-signal) 40%, transparent), transparent)',
  'radial-gradient(ellipse 50% 40% at 48% 47%, color-mix(in oklab, var(--color-signal) 22%, transparent), transparent)',
].join(', ');

/**
 * The hero's light behind the globe: a Paper GrainGradient in its sphere shape,
 * ultramarine, vermilion and scarlet moving inside a soft, grained ball, on a
 * transparent background so the charcoal hero and its topographic lines show
 * through. The settings are the ones Kai tuned on Paper's site (on a 16:9 canvas,
 * so the shader box keeps that shape); colours come from the theme tokens.
 * Hero.tsx positions it through className.
 *
 * The sphere shape ends in a hard cut (the shader multiplies by step(0, d) at the
 * rim, with no smoothing), which shows as an aliased edge on a transparent
 * background. EDGE_FADE masks it out: a circle the height of the box (the sphere's
 * size), solid to 70% of the radius (just inside the globe's edge, so the halo is
 * at full strength where it meets the globe) and fading to nothing at 98%, just
 * inside the rim. One mask layer, which Firefox draws fine.
 *
 * Size: Hero.tsx makes this element 2.24x the porthole. The 16:9 box at 86% of
 * that is about 1.08 porthole widths tall, so the sphere, faded out by 98% of its
 * radius, reaches about 1.06 porthole widths: a halo just outside the globe, whose
 * disc is 0.8 of the porthole. Change the 86% to grow or shrink the halo.
 *
 * During the descent it fades out with the globe (.porthole .sun-glow in index.css,
 * on the same --fade phase), so the two feel like one object as the map takes over.
 *
 * Paper runs the motion itself and pauses it while the canvas is off screen or the
 * tab is hidden. With reduced motion the speed is 0, so it holds one frame.
 */
const EDGE_FADE = 'radial-gradient(circle closest-side, oklch(0% 0 0) 70%, transparent 98%)';

export function SunGlow({ className }: { className?: string }) {
  const [ref, state] = useShaderGate<HTMLDivElement>();
  const still = usePrefersReducedMotion();

  const colors = useMemo(
    () => (state === 'live' ? [toHex(token.signal()), toHex(token.ember()), toHex(token.star())] : null),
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
              speed={still ? 0 : 5.03}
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
