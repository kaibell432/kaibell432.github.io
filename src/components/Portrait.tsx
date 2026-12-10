import { useMemo, Suspense } from 'react';
import { HalftoneDots } from './shaders/lazy';
import { profile } from '../content';
import { cn } from './ui';
import { token, toHex, useShaderGate } from './shaders/gate';

const PHOTO = '/kai-bell.webp';

/**
 * Kai's photo as a plate figure: square, printed as a halftone, with registration
 * crop marks at the corners. Hovering lifts the screen to show the photo.
 *
 * The screen is a Paper HalftoneDots shader: round dots on a regular grid whose
 * size follows the photo's luminance (dark areas get big dots, highlights almost
 * none), charcoal on concrete grey. The real <img> stays in the DOM under the
 * canvas, so the figure keeps its accessible name, the hover has a photo to reveal,
 * and without WebGL the plain photo shows under the old uniform CSS dot screen.
 */
export function Portrait({ className }: { className?: string }) {
  const [ref, state] = useShaderGate<HTMLDivElement>();
  const colors = useMemo(() => (state === 'live' ? { front: toHex(token.chassis()), back: toHex(token.bone()) } : null), [state]);
  const lift = 'transition-opacity duration-500 ease-out-expo group-hover:opacity-0';
  const corner = 'absolute size-5 border-ink';
  return (
    <figure className={cn('group relative', className)}>
      <span aria-hidden className={cn(corner, '-top-3 -left-3 border-t-2 border-l-2')} />
      <span aria-hidden className={cn(corner, '-top-3 -right-3 border-t-2 border-r-2')} />
      <span aria-hidden className={cn(corner, '-bottom-3 -left-3 border-b-2 border-l-2')} />
      <span aria-hidden className={cn(corner, '-right-3 -bottom-3 border-r-2 border-b-2')} />
      <div ref={ref} className="relative aspect-square overflow-hidden border-2 border-ink bg-bone-3">
        <img
          src={PHOTO}
          width={800}
          height={800}
          alt="Portrait of Kai Bell"
          loading="lazy"
          decoding="async"
          className="size-full object-cover grayscale contrast-[1.08] transition-[filter] duration-500 ease-out-expo group-hover:grayscale-0"
        />
        {colors ? (
          <Suspense fallback={null}>
            <HalftoneDots
              aria-hidden
              className={cn('absolute inset-0', lift)}
              image={PHOTO}
              speed={0}
              frame={0}
              fit="cover"
              type="classic"
              grid="square"
              size={0.3}
              radius={2.2}
              contrast={0.45}
              colorFront={colors.front}
              colorBack={colors.back}
              originalColors={false}
              inverted={false}
              grainMixer={0}
              grainOverlay={0}
            />
          </Suspense>
        ) : (
          <div aria-hidden className={cn('dot-screen absolute inset-0 opacity-45', lift)} />
        )}
      </div>
      <figcaption className="mt-3 flex justify-between stamp text-ink-muted">
        <span>{profile.name}</span>
        <span>{profile.location}</span>
      </figcaption>
    </figure>
  );
}
