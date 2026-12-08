import type { CSSProperties, ReactNode } from 'react';
import { Accordion } from '@base-ui/react/accordion';
import { ArrowTopRightIcon, PlusIcon } from '@radix-ui/react-icons';
import { certification, education, skills } from '../content';
import { SURVEY_MARGIN, useCollapsedHeight, useReveal } from '../hooks';
import { TerrainSeam } from './TopoBackground';
import { InlineList, Section } from './ui';

export function Skills() {
  // Side by side, the certification card matches the education card's height with
  // its courses shut, so opening one grows only the education card.
  const [educationRef, educationRest] = useCollapsedHeight<HTMLElement>();
  const groupsRef = useReveal<HTMLDivElement>(SURVEY_MARGIN);

  return (
    <Section
      id="skills"
      title="What I work with."
      edge="end"
      seam={<TerrainSeam band="contact" edge="bottom" />}
    >
      <div className="space-y-6">
        <div ref={groupsRef} className="survey-cols survey-cols-1 reveal grid rounded-xl bg-white ring-1 ring-black/[0.08] sm:grid-cols-2 sm:survey-cols-2 lg:grid-cols-4 lg:survey-cols-4">
          {skills.map((group) => (
            <div key={group.group} className="p-6">
              <h3 className="text-body font-bold text-accent-ink font-stretch-semi-expanded">{group.group}</h3>
              <ul className="mt-3 space-y-1.5 text-body">
                {group.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
          <article
            style={educationRest ? ({ '--education-rest': `${educationRest}px` } as CSSProperties) : undefined}
            className="relative flex flex-col overflow-hidden rounded-xl bg-main p-6 text-on-main ring-1 ring-on-main/10 sm:p-7 lg:min-h-(--education-rest)"
          >
            <h3 className="text-body font-bold tracking-tight text-balance font-stretch-semi-expanded">{certification.name}</h3>
            <p className="mt-1 text-small text-on-main-subtle">
              {certification.issuer} · {certification.code}
            </p>
            <p className="mt-4 mb-6 text-body text-pretty text-on-main-muted">{certification.description}</p>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-on-main/10 pt-4">
              <p className="text-small text-on-main-subtle tabular-nums">
                Issued {certification.issued} · Valid through {certification.expires}
              </p>
              <a
                href={certification.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-md text-small font-semibold text-accent-glow underline-offset-4 hover:underline"
              >
                Verify on Credly
                <ArrowTopRightIcon aria-hidden />
              </a>
            </div>
          </article>

          <article ref={educationRef} className="rounded-xl bg-white p-6 ring-1 ring-black/[0.08] sm:p-7">
            <h3 className="text-body font-bold tracking-tight text-balance font-stretch-semi-expanded">{education.school}</h3>
            <p className="mt-1 text-small text-muted tabular-nums">
              {education.degree} · {education.location} · {education.graduated}
            </p>

            <Accordion.Root className="mt-5 border-t border-black/[0.08]">
              <CourseItem title="Relevant coursework">
                <InlineList size="body" items={education.coursework} />
              </CourseItem>
              {education.highlights.map((h) => (
                <CourseItem key={h.course} title={h.course}>
                  <ul className="space-y-2">
                    {h.bullets.map((b) => (
                      <li key={b.slice(0, 32)} className="flex gap-3 text-body text-pretty text-ink/90">
                        <span aria-hidden className="mt-[0.6em] size-1.5 shrink-0 bg-accent" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </CourseItem>
              ))}
            </Accordion.Root>
          </article>
        </div>
      </div>
    </Section>
  );
}

function CourseItem({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Accordion.Item className="border-b border-black/[0.08]">
      <Accordion.Header>
        <Accordion.Trigger className="group flex w-full items-center justify-between gap-4 py-3.5 text-left text-body font-semibold transition-colors duration-150 hover:text-accent-ink">
          {title}
          <PlusIcon
            aria-hidden
            className="shrink-0 text-muted transition-[rotate,color] duration-200 ease-out-expo group-data-panel-open:rotate-45 group-data-panel-open:text-accent-ink"
          />
        </Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel data-collapsible-panel className="h-[var(--accordion-panel-height)] overflow-hidden transition-[height] duration-240 ease-out-expo data-ending-style:h-0 data-starting-style:h-0">
        <div className="pb-4">{children}</div>
      </Accordion.Panel>
    </Accordion.Item>
  );
}
