import type { CSSProperties } from 'react';
import { about } from '../content';
import { useReveal } from '../hooks';
import { Portrait } from './Portrait';
import { TopoBackground } from './TopoBackground';
import { InlineList, Section } from './ui';

export function About() {
  const focusRef = useReveal<HTMLDListElement>();

  return (
    <Section
      id="about"
      label="About"
      title={about.title}
      tone="bone"
      backdrop={
        <>
          <div aria-hidden className="deco survey pointer-events-none absolute inset-0" />
          <TopoBackground terrain="about" tone="bone" />
        </>
      }
    >
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-x-8">
        <div aria-hidden className="hidden lg:block" />
        <div className="grid grid-cols-1 items-start gap-12 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:gap-14 xl:grid-cols-[18rem_minmax(0,1fr)]">
          <Portrait className="mx-3 max-w-72 md:mx-3" />
          <div className="max-w-[65ch] space-y-5 text-lg leading-relaxed text-pretty">
            {about.paragraphs.map((p) => (
              <p key={p.slice(0, 24)}>{p}</p>
            ))}
          </div>
        </div>
      </div>

      {/* Focus areas as ruled rows: the term in the margin, the statement beside it. */}
      <dl ref={focusRef} className="reveal mt-16 border-t-2 border-ink lg:mt-20">
        {about.focus.map(({ title, body }, i) => (
          <div
            key={title}
            style={{ '--d': `${i * 90}ms` } as CSSProperties}
            className="rise grid grid-cols-1 gap-x-8 gap-y-1 border-b border-ink/30 py-4 lg:grid-cols-[12rem_minmax(0,1fr)]"
          >
            <dt className="font-display text-base leading-tight font-extrabold [font-stretch:125%]">{title}</dt>
            <dd className="max-w-[65ch] leading-relaxed text-pretty text-ink-muted">{body}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 grid grid-cols-1 items-baseline gap-x-8 gap-y-2 lg:grid-cols-[12rem_minmax(0,1fr)]">
        <h3 className="stamp text-ink-muted">Off the clock</h3>
        <InlineList mono={false} items={about.hobbies} />
      </div>
    </Section>
  );
}
