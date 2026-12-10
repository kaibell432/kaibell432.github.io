import { useEffect, useMemo, useRef, Suspense } from 'react';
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

/** One full drift of the core takes about half a minute; the three motions use unrelated periods so it never visibly repeats. */
const TAU = Math.PI * 2;
function drift(t: number) {
  return {
    u_focalAngle: -45 + 38 * Math.sin((t * TAU) / 26),
    u_focalDistance: 0.3 + 0.08 * Math.sin((t * TAU) / 19 + 1),
    u_distortionShift: 0.3 * Math.sin((t * TAU) / 33),
  };
}

type Mount = { setUniforms: (u: Record<string, number>) => void };

/**
 * The hero's light behind the globe: an irregular glow, ultramarine burning to
 * ember with a small scarlet point at its core, its edge stippled away to nothing.
 * Hero.tsx positions it through className.
 *
 * It is a Paper StaticRadialGradient on a transparent background (colorBack with
 * alpha 0): the shader's own falloff is the edge, so the charcoal hero and its
 * topographic lines show straight through. The colours run from the rim inward
 * (the last one sits at the focal point), so signal is repeated to keep the blue
 * wide and scarlet comes last to stay a small point. `distortion` lumps the
 * outline and `grainMixer` stipples it. The shader draws a circle, so it is drawn
 * in a square and squashed to a flatter ellipse by the transform.
 *
 * The shape drifts: the focal point swings and the lumps roll, by setting three
 * uniforms on Paper's mount directly (no React render per frame) about 30 times a
 * second. It pauses while the hero is off screen or the tab is hidden, and holds
 * still with reduced motion.
 */
export function SunGlow({ className }: { className?: string }) {
  const [ref, state] = useShaderGate<HTMLDivElement>();
  const shaderBox = useRef<HTMLDivElement>(null);

  const colors = useMemo(() => {
    if (state !== 'live') return null;
    const signal = token.signal();
    const ember = token.ember();
    const star = token.star();
    return [
      toHex(signal),
      toHex(signal),
      toHex(mixRgb(signal, ember, 0.3)),
      toHex(mixRgb(signal, ember, 0.65)),
      toHex(ember),
      toHex(mixRgb(ember, star, 0.5)),
      toHex(star),
    ];
  }, [state]);

  useEffect(() => {
    const box = shaderBox.current;
    const host = ref.current;
    if (!colors || !box || !host) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let mount: Mount | undefined;
    let raf = 0;
    let last = 0;
    let onScreen = true;
    const start = performance.now();

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < 33) return;
      last = now;
      mount ??= (box.querySelector('[data-paper-shader]') as (HTMLElement & { paperShaderMount?: Mount }) | null)?.paperShaderMount;
      mount?.setUniforms(drift((now - start) / 1000));
    };
    const sync = () => {
      const run = onScreen && !document.hidden && !reduce.matches;
      if (run && !raf) raf = requestAnimationFrame(tick);
      if (!run && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    const observer = new IntersectionObserver((entries) => {
      onScreen = entries.some((e) => e.isIntersecting);
      sync();
    });
    observer.observe(host);
    document.addEventListener('visibilitychange', sync);
    reduce.addEventListener('change', sync);
    sync();
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      reduce.removeEventListener('change', sync);
    };
  }, [colors, ref]);

  return (
    <div
      ref={ref}
      aria-hidden
      className={cn('pointer-events-none', className)}
      style={state === 'off' ? { backgroundImage: FALLBACK, opacity: 0.9 } : undefined}
    >
      {colors ? (
        <div
          ref={shaderBox}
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
