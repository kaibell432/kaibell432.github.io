import { useMemo, Suspense } from 'react';
import { StaticRadialGradient } from './shaders/lazy';
import { cn } from './ui';
import { mixRgb, token, toHex, useShaderGate } from './shaders/gate';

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
 * The hero's light behind the globe: an irregular glow, ultramarine with an ember
 * core off centre, its edge stippled away to nothing. Hero.tsx positions it
 * through className.
 *
 * It is a Paper StaticRadialGradient on a transparent background (colorBack with
 * alpha 0): the shader's own falloff is the edge, so the charcoal hero and its
 * topographic lines show straight through and no CSS mask is needed. The focal
 * point is pushed off centre for the core, `distortion` lumps the outline, and
 * `grainMixer` stipples the colour steps and the fade. The shader draws a circle,
 * so it is drawn in a square and squashed to a flatter ellipse by the transform.
 * It is static (speed 0, so no animation loop at all, with or without reduced
 * motion), drawn once and again only on resize.
 */
export function SunGlow({ className }: { className?: string }) {
  const [ref, state] = useShaderGate<HTMLDivElement>();

  const colors = useMemo(() => {
    if (state !== 'live') return null;
    const signal = token.signal();
    const ember = token.ember();
    return [toHex(signal), toHex(mixRgb(signal, ember, 0.3)), toHex(ember)];
  }, [state]);

  return (
    <div
      ref={ref}
      aria-hidden
      className={cn('pointer-events-none', className)}
      style={state === 'off' ? { backgroundImage: FALLBACK, opacity: 0.9 } : undefined}
    >
      {colors ? (
        <div
          className="absolute top-[48%] left-[47%] aspect-square w-[78%]"
          style={{ transform: 'translate(-50%, -50%) scaleY(0.46)' }}
        >
          <Suspense fallback={null}>
            <StaticRadialGradient
              className="size-full"
              speed={0}
              frame={0}
              colorBack="#00000000"
              colors={colors}
              radius={0.95}
              focalDistance={0.3}
              focalAngle={-45}
              falloff={0.1}
              mixing={1}
              distortion={0.6}
              distortionShift={0}
              distortionFreq={5}
              grainMixer={1}
              grainOverlay={0}
              minPixelRatio={1}
              maxPixelCount={2_500_000}
            />
          </Suspense>
        </div>
      ) : null}
    </div>
  );
}
