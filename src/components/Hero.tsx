import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { ArrowDownIcon, EnvelopeClosedIcon, GitHubLogoIcon, LinkedInLogoIcon } from '@radix-ui/react-icons';
import { facts, profile, projects } from '../content';
import { usePrefersReducedMotion, useScrollProgress, useStickyProgress } from '../hooks';
import { FixChart } from './FixChart';
import { Globe } from './Globe';
import { SunGlow } from './SunGlow';
import { TopoBackground } from './TopoBackground';
import { button, cn, IconLink, IconStrip } from './ui';

const d = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties;

/**
 * How much of the pinned scroll the descent uses. The rest is a hold: the finished
 * chart stays pinned for that stretch before the page moves on, so a fast scroll
 * (one wheel notch can be 100px or more) cannot carry the page off mid-descent.
 */
const DESCENT_END = 0.78;

/**
 * The hero is a pinned stage (on wide screens with motion allowed): the section is
 * taller than the viewport and the stage sticks while you scroll through it. That
 * scroll is the descent: the globe zooms in on the DC fix and dissolves into the
 * local chart of Kai's three fixes, the route draws, the contours drift apart, and
 * the plate eases up. The descent finishes at DESCENT_END and holds for the rest of
 * the pin. On big screens everything in it scales up from --fluid (see .hero-fluid).
 * Below lg the hero is an ordinary band, but the porthole pins on its own
 * (centred in the viewport) for the same descent and hold. With reduced motion
 * nothing pins.
 */
export function Hero() {
  const [ref, descent] = useScrollProgress<HTMLElement>({ end: DESCENT_END });
  const [portholeRef, near] = useStickyProgress<HTMLDivElement>('(max-width: 63.99rem)', DESCENT_END);
  // Without WebGL the globe cannot draw, so the local chart takes the porthole.
  const [noGlobe, setNoGlobe] = useState(false);
  const onGlobeError = useCallback(() => setNoGlobe(true), []);
  // The stacked chart below the globe is for reduced motion only; otherwise the descent's chart is the one.
  const reducedMotion = usePrefersReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const plateRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null);
  useNameFit(stageRef, plateRef, nameRef);
  const certified = facts.find((f) => f.label === 'Certified')!;
  const studied = facts.find((f) => f.label === 'Studied')!;

  return (
    <section
      ref={ref}
      id="top"
      aria-label="Introduction"
      className="hero-fluid relative bg-chassis text-on-chassis lg:h-[215svh] motion-reduce:lg:h-auto"
    >
      {/* overflow-clip, not hidden: hidden would make this a scroll container and stop the porthole pinning below lg. */}
      <div className="relative flex flex-col overflow-clip lg:sticky lg:top-0 lg:h-svh motion-reduce:lg:static motion-reduce:lg:h-auto">
        <TopoBackground terrain="hero" parallax />

        <div ref={stageRef} className="container-site container-hero relative grid flex-1 grid-cols-1 items-center gap-10 motion-reduce:lg:items-start min-h-0 pt-[5.75rem] pb-10 lg:grid-cols-12 lg:gap-8 lg:pt-[5.5rem] lg:pb-6">
          {/* The spec plate. It eases up and back as the descent runs. */}
          <div
            ref={plateRef}
            className="plate-in relative z-10 bg-bone text-ink lg:col-span-7 lg:translate-y-[calc(var(--p,0)*-3rem)]"
            style={d(0)}
          >
            <div className="@container border-2 border-ink px-5 py-4 sm:p-7 lg:px-8 lg:py-6">
              <div className="flex items-center justify-between gap-4 border-b-2 border-ink pb-2.5 stamp">
                <span className="whitespace-nowrap">Front end · Data</span>
                {/* Phones get the short form, so the header stays on one line. */}
                <span className="whitespace-nowrap sm:hidden">DC area</span>
                <span className="whitespace-nowrap max-sm:hidden">{profile.location}</span>
              </div>

              {/*
                The name is sized to the plate: "BELL" is 3.585em wide, so 27.5cqi (of the plate's inner width) runs it
                edge to edge. On the pinned stage useNameFit also caps it (--name-cap) at the height the stage has left,
                so a short window gets a smaller name rather than a plate that runs under the belt.
              */}
              <h1
                ref={nameRef}
                className="mt-3 font-wide text-[clamp(3.25rem,min(27.5cqi,var(--name-cap,14em)),14em)] leading-[0.8] font-black tracking-[-0.045em] uppercase [font-stretch:150%]"
              >
                Kai
                <br />
                Bell
              </h1>

              {/* Stamped fields: every value here is a fact from content.ts. */}
              <dl className="mt-4 grid grid-cols-2 border-t-2 border-ink sm:grid-cols-6">
                <Field label="Role" className="col-span-2 sm:col-span-3" delay={260}>
                  {profile.role}
                </Field>
                <Field label="Unit" className="col-span-2 border-t sm:col-span-3 sm:border-t-0 sm:border-l sm:pl-3" delay={320}>
                  {profile.company} · {profile.division}
                </Field>
                <Field label="Certified" className="col-span-2 border-t sm:col-span-3" delay={380}>
                  {certified.value}
                </Field>
                <Field label="Studied" className="col-span-2 border-t sm:col-span-3 sm:border-l sm:pl-3" delay={440}>
                  {studied.value}
                </Field>
              </dl>

              <p className="mt-4 max-w-2xl text-[1.2rem] leading-snug font-semibold text-balance sm:text-[1.5em] lg:text-[1.4em]">
                I build React tools that make large geospatial datasets faster to work through.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a href="#projects" className={cn(button.primaryOnBone, 'lg:text-[0.8125em]')}>
                  See my work
                  <ArrowDownIcon aria-hidden />
                </a>
                {/* One action; the résumé lives in the header, always in reach. The ways to reach Kai sit in one joined strip. */}
                <IconStrip label="Contact">
                  <IconLink tone="bone" joined href={`mailto:${profile.email}`} label="Email">
                    <EnvelopeClosedIcon aria-hidden className="size-5" />
                  </IconLink>
                  <IconLink tone="bone" joined href={profile.linkedin} label="LinkedIn">
                    <LinkedInLogoIcon aria-hidden className="size-5" />
                  </IconLink>
                  <IconLink tone="bone" joined href={profile.github} label="GitHub">
                    <GitHubLogoIcon aria-hidden className="size-5" />
                  </IconLink>
                </IconStrip>
              </div>
            </div>
          </div>

          {/* The porthole: the globe behind a reticle, rising out of the light. Descending dissolves it into the local chart.
              Below lg the spacer after it is the porthole's pinned stretch (a sticky box cannot move into its parent's
              padding, so the stretch has to be content): it sticks centred in the viewport (its height is the column
              width, min(100vw - 2rem, 26rem, 100svh - 6rem), the last for landscape phones) while the descent runs, then
              scrolls on. */}
          <div className="relative mx-auto w-full max-w-[26rem] max-lg:max-w-[min(26rem,calc(100svh-6rem))] lg:col-span-5 lg:max-w-[min(32em,58svh)]">
            <div
              ref={portholeRef}
              className="porthole relative motion-safe:max-lg:sticky motion-safe:max-lg:top-[max(4.5rem,calc(50svh-min(50vw-1rem,13rem,50svh-3rem)))]"
            >
              <SunGlow className="absolute -inset-[62%] translate-x-[13%] translate-y-[15%]" />
              <Reticle />
              {noGlobe ? (
                <FixChart />
              ) : (
                <>
                  <Globe descent={descent} near={near} onError={onGlobeError} />
                  {reducedMotion ? null : <FixChart className="descent-in" />}
                </>
              )}
            </div>
            <div aria-hidden className="hidden h-[85svh] motion-safe:max-lg:block" />
            {noGlobe || !reducedMotion ? null : <FixChart className="descent-stack rise-in mt-12" />}
          </div>
        </div>

        {/* The belt along the bottom: the grain gradient, then the project manifest (wide screens; Projects lists them below). */}
        <div aria-hidden className="signal-band h-2 shrink-0" />
        <nav aria-label="Projects" className="relative hidden shrink-0 border-t-2 border-on-chassis bg-chassis lg:block">
          <ol className="container-site container-hero grid grid-cols-5 grid-rows-[auto_1fr]">
            {projects.map((p, i) => {
              const kbr = p.kind === 'work';
              return (
                <li key={p.id} className={cn('rise-in row-span-2 grid grid-rows-subgrid', i > 0 && 'border-l border-on-chassis/20')} style={d(1100 + i * 80)}>
                  <a
                    href={`#project-${p.id}`}
                    className="group row-span-2 grid grid-rows-subgrid py-4 pr-3 pl-4 transition-colors duration-150 hover:bg-chassis-3 focus-visible:bg-chassis-3 focus-visible:outline-none"
                  >
                    <span className={cn('line-clamp-2 stamp', kbr ? 'text-signal-ink' : 'text-on-chassis-subtle')}>
                      {p.context}
                    </span>
                    <span className="mt-1.5 font-display text-[1.05em] leading-tight font-bold text-balance [font-stretch:115%] group-hover:underline group-focus-visible:underline">
                      {p.title}
                    </span>
                  </a>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>
    </section>
  );
}

/** When the hero is a pinned stage: wide screens with motion allowed. */
const PINNED = '(min-width: 64rem) and (prefers-reduced-motion: no-preference)';

/**
 * Caps the hero name's size at the height the pinned stage has left for it. The
 * stage's grid row has a fixed height (the viewport less the header room and the
 * belt), and the plate must fit inside it. Only the name's size is free, and the
 * name is two lines of 0.8 leading, so growing it by x grows the plate by 1.6x:
 * the cap is the current size plus the spare height over 1.6. It is measured
 * (rather than written as a formula) because the rest of the plate wraps to a
 * different number of lines at each width. Re-measured whenever the stage or the
 * plate resizes, and once the fonts load; setting the cap resizes the plate, but
 * the next measurement gives the same cap, so it settles at once.
 */
function useNameFit(
  stageRef: RefObject<HTMLDivElement | null>,
  plateRef: RefObject<HTMLDivElement | null>,
  nameRef: RefObject<HTMLHeadingElement | null>,
) {
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const plate = plateRef.current;
    const name = nameRef.current;
    if (!stage || !plate || !name) return;
    const mq = window.matchMedia(PINNED);

    const fit = () => {
      if (!mq.matches) {
        name.style.removeProperty('--name-cap');
        return;
      }
      const cs = getComputedStyle(stage);
      const room = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const size = parseFloat(getComputedStyle(name).fontSize);
      const cap = Math.max(0, size + (room - plate.offsetHeight) / 1.6);
      const prev = parseFloat(name.style.getPropertyValue('--name-cap'));
      if (!(Math.abs(cap - prev) < 0.5)) name.style.setProperty('--name-cap', `${cap.toFixed(1)}px`);
    };

    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(stage);
    ro.observe(plate);
    mq.addEventListener('change', fit);
    void document.fonts?.ready.then(fit);
    return () => {
      ro.disconnect();
      mq.removeEventListener('change', fit);
    };
  }, [stageRef, plateRef, nameRef]);
}

function Field({
  label,
  children,
  className,
  delay,
}: {
  label: string;
  children: ReactNode;
  className?: string;
  delay: number;
}) {
  return (
    <div className={cn('rise-in border-ink py-2.5 pr-3', className)} style={d(delay)}>
      <dt className="stamp text-ink-muted">{label}</dt>
      <dd className="mt-1 text-[0.95em] leading-snug font-semibold text-pretty">{children}</dd>
    </div>
  );
}

/** Crosshair and degree ticks around the porthole, drawn in thin bone. */
function Reticle() {
  const ticks = Array.from({ length: 72 }, (_, i) => i * 5);
  return (
    <svg aria-hidden viewBox="-110 -110 220 220" className="deco pointer-events-none absolute -inset-[9%] size-[118%] overflow-visible">
      <g stroke="var(--color-on-chassis)" fill="none">
        <circle r="104" strokeOpacity="0.22" strokeWidth="0.4" />
        {ticks.map((deg) => (
          <line
            key={deg}
            x1="0"
            y1={deg % 45 === 0 ? -110 : -107}
            x2="0"
            y2="-104"
            strokeOpacity={deg % 45 === 0 ? 0.6 : 0.25}
            strokeWidth={deg % 45 === 0 ? 0.7 : 0.4}
            transform={`rotate(${deg})`}
          />
        ))}
        <line x1="-118" y1="0" x2="-92" y2="0" strokeOpacity="0.5" strokeWidth="0.5" />
        <line x1="92" y1="0" x2="118" y2="0" strokeOpacity="0.5" strokeWidth="0.5" />
        <line x1="0" y1="-118" x2="0" y2="-112" strokeOpacity="0.5" strokeWidth="0.5" />
      </g>
      {/* The arc of the reticle that tracks the descent, in the signal. */}
      <circle
        r="104"
        fill="none"
        className="max-lg:hidden motion-reduce:hidden"
        stroke="var(--color-signal)"
        strokeWidth="1.4"
        pathLength={100}
        strokeDasharray="100"
        style={{ strokeDashoffset: 'calc(100 - var(--p, 0) * 100)' }}
        transform="rotate(-90)"
      />
    </svg>
  );
}
