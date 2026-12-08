import { useRef, type CSSProperties } from 'react';
import { ArrowRightIcon, FileTextIcon } from '@radix-ui/react-icons';
import { profile } from '../content';
import { useHeightVar } from '../hooks';
import { TopoBackground, useHeroView } from './TopoBackground';
import { ViewerLink } from './Viewer';
import { Traverse, useFitHeroView } from './Traverse';
import { button } from './ui';

const delay = (ms: number) => ({ '--reveal-delay': `${ms}ms` }) as CSSProperties;

/**
 * Centred monumental name over a wide stage. The name, the current title and one
 * line about the work sit centred at the top with a single action; the stage below
 * carries the project traverse across the hero's topography, so the first screen
 * shows the work itself.
 */
export function Hero() {
  const ref = useHeightVar<HTMLElement>('--hero-h');
  const stageRef = useRef<HTMLDivElement>(null);
  // One terrain view for the backdrop, the traverse and About's seam, fitted so the route sits centred in the stage.
  useFitHeroView(ref, stageRef);
  const view = useHeroView();

  return (
    <section
      ref={ref}
      id="top"
      aria-label="Introduction"
      className="relative flex flex-col overflow-hidden bg-main text-on-main route:min-h-svh"
    >
      <TopoBackground view={view} />

      <div className="container-site relative flex flex-col items-center pt-28 text-center sm:pt-32">
        <h1
          className="hero-in text-[clamp(4.5rem,min(15vw,26svh),14rem)] leading-[0.88] font-extrabold tracking-[-0.04em] font-stretch-semi-expanded"
          style={delay(0)}
        >
          Kai Bell
        </h1>

        {/* Current title as the name's byline; the accent square marks the current position. */}
        <p className="hero-in mt-5 flex items-center gap-3 text-body font-medium text-on-main-muted" style={delay(80)}>
          <span aria-hidden className="size-1.5 shrink-0 bg-accent" />
          {profile.role} · {profile.company}
        </p>

        <p className="hero-in mt-4 max-w-3xl text-heading font-medium text-balance" style={delay(160)}>
          I build React front ends for <span className="whitespace-nowrap">data-heavy</span> work, from{' '}
          <span className="text-accent">geospatial analysis</span> to data repositories.
        </p>

        <div className="hero-in mt-8" style={delay(240)}>
          {profile.resumeUrl ? (
            <ViewerLink item={{ kind: 'pdf', title: 'Résumé', src: profile.resumeUrl }} className={button.primary}>
              <FileTextIcon aria-hidden />
              Résumé
            </ViewerLink>
          ) : (
            <a href="#contact" className={button.primary}>
              Get in touch
              <ArrowRightIcon aria-hidden />
            </a>
          )}
        </div>
      </div>

      {/* The stage: from 1024px the traverse is plotted across it on the terrain; below, a station list. */}
      <div ref={stageRef} className="relative mt-14 flex-1 px-4 pb-16 sm:px-6 route:mt-6 route:mb-8 route:min-h-[19rem] route:px-0 route:pb-0">
        <Traverse />
      </div>
    </section>
  );
}
