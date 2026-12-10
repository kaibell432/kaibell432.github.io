import { profile } from '../content';
import { cn } from './ui';

/**
 * Kai's photo as a plate figure: square, in greyscale, with registration crop marks
 * at the corners. Hovering brings the colour up.
 */
export function Portrait({ className }: { className?: string }) {
  const corner = 'absolute size-5 border-ink';
  return (
    <figure className={cn('group relative', className)}>
      <span aria-hidden className={cn(corner, '-top-3 -left-3 border-t-2 border-l-2')} />
      <span aria-hidden className={cn(corner, '-top-3 -right-3 border-t-2 border-r-2')} />
      <span aria-hidden className={cn(corner, '-bottom-3 -left-3 border-b-2 border-l-2')} />
      <span aria-hidden className={cn(corner, '-right-3 -bottom-3 border-r-2 border-b-2')} />
      <div className="relative aspect-square overflow-hidden border-2 border-ink bg-bone-3">
        <img
          src="/kai-bell.webp"
          width={800}
          height={800}
          alt="Portrait of Kai Bell"
          loading="lazy"
          decoding="async"
          className="size-full object-cover grayscale contrast-[1.08] transition-[filter] duration-500 ease-out-expo group-hover:grayscale-0"
        />
      </div>
      <figcaption className="mt-3 flex justify-between stamp text-ink-muted">
        <span>{profile.name}</span>
        <span>{profile.location}</span>
      </figcaption>
    </figure>
  );
}
