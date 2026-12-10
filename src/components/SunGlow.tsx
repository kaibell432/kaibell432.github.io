import { Suspense, useMemo, type CSSProperties } from 'react';
import { StaticRadialGradient } from './shaders/lazy';
import { cn } from './ui';
import { token, toHex, useShaderGate } from './shaders/gate';

/**
 * The no-WebGL light: the same irregular glow from offset ellipses, signal blue in
 * different sizes (no red, so nothing can blend violet). Each layer fades to
 * transparent on its own, so no mask is needed for the edge.
 */
const FALLBACK = [
  'radial-gradient(ellipse 38% 27% at 44% 50% in oklch, var(--color-signal) 0%, color-mix(in oklch, var(--color-signal) 70%, transparent) 50%, transparent 100%)',
  'radial-gradient(ellipse 22% 33% at 61% 33% in oklch, color-mix(in oklch, var(--color-signal) 70%, transparent), transparent)',
  'radial-gradient(ellipse 30% 17% at 31% 62% in oklch, color-mix(in oklch, var(--color-signal) 60%, transparent), transparent)',
  'radial-gradient(ellipse 15% 20% at 24% 41% in oklch, color-mix(in oklch, var(--color-signal) 40%, transparent), transparent)',
  'radial-gradient(ellipse 50% 40% at 48% 47% in oklch, color-mix(in oklch, var(--color-signal) 22%, transparent), transparent)',
].join(', ');

/**
 * The hero's light behind the globe: a still, irregular glow, ultramarine with a
 * small red point at its core, its edge stippled away to nothing. Hero.tsx
 * positions it through className.
 *
 * It is a Paper StaticRadialGradient on a transparent background (colorBack with
 * alpha 0): the shader's own falloff is the edge, so the charcoal hero and its
 * topographic lines show straight through. The colours run from the rim inward
 * (the last one sits at the focal point): signal three times and signal-hi keep
 * the blue wide, then the steps signal-deep, dark, star-deep (index.css :root) so
 * the blue never blends straight into red (that turns violet), and the star last,
 * so the red is a small point, one colour in eight. `distortion` lumps the outline
 * and `grainMixer` stipples it. The shader draws a circle, so it is drawn in a
 * square and squashed to a flatter ellipse by the transform.
 *
 * It does not move (speed 0, no drift): the hero's motion is the descent. During
 * the descent it fades out with the globe (.porthole .sun-glow in index.css, on
 * the same --fade phase).
 */
export function SunGlow({ className }: { className?: string }) {
  const [ref, state] = useShaderGate<HTMLDivElement>();

  const colors = useMemo(() => {
    if (state !== 'live') return null;
    const signal = token.signal();
    return [signal, signal, signal, token.signalHi(), token.signalDeep(), token.dark(), token.starDeep(), token.star()].map(toHex);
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
