import { Suspense, useMemo, type CSSProperties } from 'react';
import { GrainGradient } from './shaders/lazy';
import { usePrefersReducedMotion } from '../hooks';
import { token, toHex, useShaderGate } from './shaders/gate';

/** The no-WebGL light: soft signal glows in the top-left and bottom-right corners. */
const FALLBACK = [
  'radial-gradient(42% 62% at 0% 0% in oklch, color-mix(in oklch, var(--color-signal) 55%, transparent), transparent 70%)',
  'radial-gradient(42% 62% at 100% 100% in oklch, color-mix(in oklch, var(--color-signal) 55%, transparent), transparent 70%)',
].join(', ');

/**
 * How far the light may reach. Paper's corners shape swings a long way as it
 * animates, from nearly gone to well across the hero, and the swing is fixed in
 * the shader. This mask caps it: each corner is solid near its own corner and
 * fades out before the plate and the globe, so the swell is clipped softly and
 * only the corners breathe.
 */
const REACH_MASK =
  'radial-gradient(42% 62% at 0% 0%, oklch(0% 0 0) 35%, transparent 100%), radial-gradient(42% 62% at 100% 100%, oklch(0% 0 0) 35%, transparent 100%)';
const REACH: CSSProperties = { maskImage: REACH_MASK, WebkitMaskImage: REACH_MASK };

/**
 * Ambient light in the hero's corners: Paper's GrainGradient in its "corners"
 * shape, over the whole stage on a transparent background. It lights two opposite
 * corners (turned 90 degrees from Paper's default so they are the top left,
 * behind the brand, and the bottom right, where the band's red end runs out) and
 * leaves the middle clear, so the globe stands on plain charcoal.
 *
 * Colours from the clear middle out to each corner's tip: transparent signal
 * three times, signal twice, and the star at the very tip. Zoomed in a little
 * (scale 1.15) the tip sits mostly outside the frame, so the red only shows as
 * the light swells. Slow (speed 0.25); still under reduced motion.
 */
export function HeroCorners() {
  const [ref, state] = useShaderGate<HTMLDivElement>();
  const still = usePrefersReducedMotion();

  const colors = useMemo(() => {
    if (state !== 'live') return null;
    const signal = toHex(token.signal());
    const clear = `${signal}00`;
    return [clear, clear, clear, signal, signal, toHex(token.star())];
  }, [state]);

  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute inset-0"
      style={state === 'off' ? { backgroundImage: FALLBACK } : REACH}
    >
      {colors ? (
        <Suspense fallback={null}>
          <GrainGradient
            className="size-full"
            colors={colors}
            colorBack="#00000000"
            shape="corners"
            fit="none"
            rotation={90}
            scale={1.15}
            speed={still ? 0 : 0.25}
            frame={0}
            softness={0.9}
            intensity={0.15}
            noise={0.15}
            minPixelRatio={1}
            maxPixelCount={2_500_000}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
