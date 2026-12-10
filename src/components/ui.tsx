import { type ReactNode } from 'react';
import { Toast } from '@base-ui/react/toast';
import { Toolbar } from '@base-ui/react/toolbar';
import { Tooltip } from '@base-ui/react/tooltip';
import { CheckIcon, Cross2Icon } from '@radix-ui/react-icons';
import { useReveal } from '../hooks';

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(' ');
}

/**
 * Buttons are stamped plates: square, 2px edged, set in the expanded display face.
 * Hover and focus register the second keyline behind them.
 */
const buttonCore =
  'items-center justify-center gap-2.5 font-display text-[0.8125rem] font-bold tracking-[0.06em] uppercase whitespace-nowrap select-none transition-[translate,box-shadow,background-color,color] duration-150 ease-out [font-stretch:120%] hover:keyline focus-visible:keyline focus-visible:outline-none active:translate-0 active:shadow-none';
const buttonBase = cn('inline-flex h-12 px-5 border-2', buttonCore);

export const button = {
  /** The action. Signal plate, white type. */
  primary: cn(buttonBase, 'border-signal bg-signal text-on-signal [--keyline:var(--color-on-chassis)]'),
  /** The action on a bone ground: the keyline is ink. */
  primaryOnBone: cn(buttonBase, 'border-ink bg-signal text-on-signal [--keyline:var(--color-ink)]'),
  /** Compact action for the header. Sets no display, so callers choose it. */
  primaryCompact: cn(buttonCore, 'h-11 px-4 md:h-9 md:px-3.5 border-2 border-signal bg-signal text-on-signal [--keyline:var(--color-on-chassis)]'),
  ghostChassis: cn(buttonBase, 'border-on-chassis/40 text-on-chassis hover:border-on-chassis'),
  ghostBone: cn(buttonBase, 'border-ink text-ink'),
  /** A bone plate on the chassis. */
  bone: cn(buttonBase, 'border-bone bg-bone text-ink'),
};

/** Plain inline list for stacks, coursework and hobbies, separated by small squares. */
export function InlineList({
  items,
  label,
  tone = 'bone',
  mono = true,
  signal = false,
  className,
}: {
  items: string[];
  label?: string;
  tone?: 'bone' | 'chassis';
  mono?: boolean;
  /** Mark the separators in the signal (current or KBR work only). */
  signal?: boolean;
  className?: string;
}) {
  return (
    <ul
      aria-label={label}
      className={cn(
        'flex flex-wrap items-center gap-x-2.5 gap-y-1.5',
        mono ? 'font-mono text-[0.8125rem] [font-stretch:90%]' : 'text-base',
        tone === 'chassis' ? 'text-on-chassis-muted' : mono ? 'text-ink-muted' : 'text-ink',
        className,
      )}
    >
      {items.map((item, i) => (
        <li key={item} className="flex items-center gap-2.5">
          {i > 0 ? (
            <span
              aria-hidden
              className={cn('size-1 shrink-0', signal ? 'bg-signal' : tone === 'chassis' ? 'bg-on-chassis/50' : 'bg-ink/60')}
            />
          ) : null}
          {item}
        </li>
      ))}
    </ul>
  );
}

type Tone = 'chassis' | 'bone';

/**
 * A section: a 2px rule across the top with its name stamped in the margin
 * beside (never above) the heading. Bone sections are paper plates on the chassis.
 */
export function Section({
  id,
  label,
  title,
  intro,
  tone = 'chassis',
  className,
  backdrop,
  children,
}: {
  id: string;
  label: string;
  title: ReactNode;
  intro?: ReactNode;
  tone?: Tone;
  className?: string;
  /** Full-bleed decorative layer behind the content */
  backdrop?: ReactNode;
  children: ReactNode;
}) {
  const headerRef = useReveal<HTMLDivElement>();
  const bone = tone === 'bone';

  return (
    <section
      id={id}
      aria-labelledby={`${id}-label ${id}-title`}
      className={cn(
        'relative py-20 sm:py-28',
        bone ? 'bg-bone text-ink' : 'bg-chassis text-on-chassis',
        className,
      )}
    >
      {backdrop ?? (bone ? <div aria-hidden className="deco survey pointer-events-none absolute inset-0" /> : null)}
      <div className="container-site relative">
        <div ref={headerRef} className="reveal mb-12 sm:mb-16">
          <div className={cn('rule-draw h-0.5', bone ? 'bg-ink' : 'bg-on-chassis')} />
          <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-3 lg:grid-cols-[12rem_minmax(0,1fr)]">
            {/* The section's name, held in the margin beside the heading. It leads the
                landmark's accessible name (label first, then the heading). */}
            <p id={`${id}-label`} className={cn('stamp lg:pt-3', bone ? 'text-ink-muted' : 'text-on-chassis-subtle')}>
              {label}
            </p>
            <div className="min-w-0">
              <h2
                id={`${id}-title`}
                className="max-w-4xl font-wide text-[2rem] leading-[0.98] font-extrabold tracking-[-0.03em] text-balance sm:text-5xl lg:text-[3.75rem]"
              >
                {title}
              </h2>
              {intro ? (
                <p className={cn('mt-5 max-w-2xl text-lg leading-relaxed text-pretty', bone ? 'text-ink-muted' : 'text-on-chassis-muted')}>
                  {intro}
                </p>
              ) : null}
            </div>
          </div>
        </div>
        {children}
      </div>
    </section>
  );
}

export const tooltipPopup =
  'bg-bone px-2 py-1 stamp text-ink origin-[var(--transform-origin)] transition-[transform,opacity] duration-150 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0 data-instant:transition-none';

/** Icon-only link with an accessible name and a Base UI tooltip. */
const JOINED_CELL =
  'grid aspect-square h-full place-items-center text-ink transition-colors duration-150 hover:bg-ink hover:text-bone focus-visible:bg-ink focus-visible:text-bone focus-visible:outline-none';

/**
 * A row of joined icon links on bone: one 2px ink plate, the height of a button,
 * split by ink rules. It is a Base UI Toolbar, so the row is one tab stop and the
 * arrow keys move between its links; fill it with `IconLink joined`.
 */
export function IconStrip({ children, label, className }: { children: ReactNode; label: string; className?: string }) {
  return (
    <Toolbar.Root aria-label={label} className={cn('flex h-12 divide-x-2 divide-ink border-2 border-ink', className)}>
      {children}
    </Toolbar.Root>
  );
}

export function IconLink({
  href,
  label,
  children,
  tone = 'chassis',
  joined = false,
}: {
  href: string;
  label: string;
  children: ReactNode;
  tone?: Tone;
  /** One cell of an IconStrip (rendered as its Toolbar.Link): no edge of its own, and hover inverts the cell instead of lifting it. */
  joined?: boolean;
}) {
  const linkProps = {
    href,
    'aria-label': label,
    ...(href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {}),
  };
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={
          joined ? (
            <Toolbar.Link {...linkProps} className={JOINED_CELL} />
          ) : (
            <a
              {...linkProps}
              className={cn(
                'grid size-12 place-items-center border-2 transition-[translate,box-shadow,color,border-color] duration-150 hover:keyline focus-visible:keyline focus-visible:outline-none',
                tone === 'chassis'
                  ? 'border-on-chassis/25 text-on-chassis-muted hover:border-on-chassis hover:text-on-chassis [--keyline:var(--color-signal)]'
                  : 'border-ink/30 text-ink hover:border-ink [--keyline:var(--color-signal)]',
              )}
            />
          )
        }
      >
        {children}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner sideOffset={8}>
          <Tooltip.Popup className={tooltipPopup}>{label}</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

/** Renders toasts queued with Toast.useToastManager(). */
export function Toaster() {
  const { toasts } = Toast.useToastManager();
  return (
    <Toast.Portal>
      <Toast.Viewport className="fixed right-4 bottom-4 z-50 w-[calc(100vw-2rem)] sm:right-6 sm:bottom-6 sm:w-80">
        {toasts.map((toast) => (
          <Toast.Root
            key={toast.id}
            toast={toast}
            className="absolute right-0 bottom-0 w-full border-2 border-bone bg-chassis text-on-chassis transition-[translate,opacity] duration-300 ease-out-expo data-ending-style:translate-y-3 data-ending-style:opacity-0 data-limited:opacity-0 data-starting-style:translate-y-3 data-starting-style:opacity-0"
          >
            <Toast.Content className="flex items-start gap-3 p-4">
              <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-signal-ink" />
              <div className="min-w-0 flex-1">
                <Toast.Title className="stamp text-on-chassis" />
                <Toast.Description className="mt-1 text-[0.8125rem] break-words text-on-chassis-muted" />
              </div>
              <Toast.Close
                aria-label="Dismiss"
                className="-m-2 grid size-11 shrink-0 place-items-center text-on-chassis-subtle hover:text-on-chassis"
              >
                <Cross2Icon aria-hidden />
              </Toast.Close>
            </Toast.Content>
          </Toast.Root>
        ))}
      </Toast.Viewport>
    </Toast.Portal>
  );
}
