import { Suspense, useMemo, type CSSProperties } from 'react';
import { GodRays } from './shaders/lazy';
import { usePrefersReducedMotion } from '../hooks';
import { cn } from './ui';
import { token, toHex, useShaderGate } from './shaders/gate';

/*
 * Geometry. Hero.tsx makes this element square and 2.24x the porthole
 * (-inset-[62%]). The globe's disc is 0.8 of the porthole, so in this element's
 * closest-side radial terms (100% = half its width) the globe's edge sits at
 * 0.8 / 2.24 = 35.7%. Everything below is placed against that number.
 */

/** The band the aurora lives in: from just under the globe's edge (the globe covers it) out to about a fifth of the globe's radius above it, brightest at the horizon. */
const BAND =
  'radial-gradient(circle closest-side, transparent 34%, oklch(0% 0 0) 35.5%, oklch(0% 0 0 / 0.75) 38%, oklch(0% 0 0 / 0.3) 44%, transparent 52%)';

/** The arc of the rim it shows on: the upper left, fading out toward the bottom left and the upper right (a separate element, so Firefox never composites two mask layers). */
const ARC =
  'conic-gradient(from 210deg, transparent 0deg, oklch(0% 0 0 / 0.6) 45deg, oklch(0% 0 0) 95deg, oklch(0% 0 0 / 0.6) 140deg, transparent 190deg)';

/** The thin line of light right on the horizon, where the aurora meets the planet. */
const AIRGLOW =
  'radial-gradient(circle closest-side, transparent 35%, var(--color-signal-ink) 35.8%, var(--color-signal) 36.6%, transparent 38.5%)';

/** A soft wash in the upper band, vermilion fading to scarlet: the aurora's high red layer. */
const HIGH_WASH =
  'radial-gradient(circle closest-side, transparent 37%, color-mix(in oklab, var(--color-ember) 35%, transparent) 42%, color-mix(in oklab, var(--color-star) 18%, transparent) 47%, transparent 52%)';

/**
 * The hero's light: an aurora seen low across the planet's edge from orbit. A thin
 * ultramarine line hugs the globe's horizon on its upper left, and faint curtains
 * rise straight off it, blue at the horizon with vermilion and a little scarlet
 * higher up, fading into the dark.
 *
 * The curtains are Paper's GodRays, centred on the globe so its rays leave the rim
 * radially. CSS masks cut them to a band just above the globe (BAND) and to the
 * upper-left arc (ARC); the airglow line and the high red wash are CSS layers in
 * the same masks. GodRays only makes straight rays, so the curtains rise rather
 * than fold. Colours come from the theme tokens. Without WebGL the CSS layers show
 * alone, which still reads as a glowing edge.
 *
 * Paper runs the shimmer on its own clock and pauses it off screen and in hidden
 * tabs; with reduced motion the speed is 0, so it holds one frame. During the
 * descent the whole thing fades out with the globe (.porthole .sun-glow in
 * index.css, on the same --fade phase), so the two leave together.
 */
export function SunGlow({ className }: { className?: string }) {
  const [ref, state] = useShaderGate<HTMLDivElement>();
  const still = usePrefersReducedMotion();

  const colors = useMemo(
    () =>
      state === 'live'
        ? {
            rays: [toHex(token.signal()), toHex(token.signal()), toHex(token.ember()), toHex(token.star())],
            bloom: toHex(token.signal()),
          }
        : null,
    [state],
  );

  return (
    <div
      ref={ref}
      aria-hidden
      className={cn('sun-glow pointer-events-none', className)}
      style={state === 'off' ? ({ opacity: 0.9, '--glow-base': 0.9 } as CSSProperties) : undefined}
    >
      <div className="absolute inset-0" style={{ maskImage: BAND, WebkitMaskImage: BAND }}>
        <div className="absolute inset-0" style={{ maskImage: ARC, WebkitMaskImage: ARC }}>
          <div className="absolute inset-0" style={{ backgroundImage: HIGH_WASH }} />
          {colors ? (
            <Suspense fallback={null}>
              <GodRays
                className="absolute inset-0"
                colors={colors.rays}
                colorBack="#00000000"
                colorBloom={colors.bloom}
                speed={still ? 0 : 0.5}
                frame={0}
                density={0.45}
                spotty={0.35}
                intensity={0.75}
                midSize={0}
                midIntensity={0}
                bloom={0.4}
                minPixelRatio={1}
                maxPixelCount={2_500_000}
              />
            </Suspense>
          ) : null}
          <div className="absolute inset-0" style={{ backgroundImage: AIRGLOW }} />
        </div>
      </div>
    </div>
  );
}
