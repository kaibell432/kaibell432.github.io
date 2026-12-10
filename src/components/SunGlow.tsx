import { cn } from './ui';

/**
 * The hero's light behind the globe. Placeholder: renders the CSS .sun layer until
 * the shader version replaces it. Hero.tsx positions it through className.
 */
export function SunGlow({ className }: { className?: string }) {
  return <div aria-hidden className={cn('sun pointer-events-none', className)} />;
}
