import type { CSSProperties, ReactNode } from 'react';
import { Accordion } from '@base-ui/react/accordion';
import { ArrowTopRightIcon, PlusIcon } from '@radix-ui/react-icons';
import { certification, education, legend, skills } from '../content';
import { useCollapsedHeight, useReveal } from '../hooks';
import { TopoBackground } from './TopoBackground';
import { cn, InlineList, Section } from './ui';

export function Skills() {
  // Side by side, the certification plate matches the education plate's height with
  // its courses shut, so opening one grows only the education plate.
  const [educationRef, educationRest] = useCollapsedHeight<HTMLElement>();
  const matrixRef = useReveal<HTMLDivElement>();

  return (
    <Section
      id="skills"
      label="Skills & credentials"
      title="Languages, frameworks, and tools."
      className="pb-16 sm:pb-20"
      backdrop={<TopoBackground terrain="skills" className="opacity-70" />}
    >
      <div className="space-y-8">
        {/* The spec matrix: one ruled table, a column per group. */}
        <div ref={matrixRef} className="reveal grid border-2 border-on-chassis sm:grid-cols-2 lg:grid-cols-4">
          {skills.map((group, i) => (
            <div
              key={group.group}
              style={{ '--d': `${i * 90}ms` } as CSSProperties}
              className="rise border-on-chassis/30 not-first:border-t sm:not-first:border-t-0 sm:nth-[n+3]:border-t sm:even:border-l lg:nth-[n+3]:border-t-0 lg:not-first:border-l"
            >
              <h3 className="flex items-center justify-between border-b-2 border-on-chassis/30 px-5 py-3 stamp text-on-chassis">
                {group.group}
              </h3>
              <ul className="px-5 py-4">
                {group.items.map((item) => (
                  <li key={item} className="border-b border-dashed border-on-chassis/15 py-1.5 text-base font-medium last:border-0">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-start">
          <article
            style={educationRest ? ({ '--education-rest': `${educationRest}px` } as CSSProperties) : undefined}
            className="relative flex flex-col border-2 border-bone bg-bone text-ink lg:min-h-(--education-rest)"
          >
            <PlateHeader icon={legend.certified} className="border-ink text-ink-muted">
              Certification
            </PlateHeader>
            <div className="flex flex-1 flex-col p-6 sm:p-8">
              <h3 className="font-wide text-2xl leading-[1.05] font-extrabold tracking-[-0.02em] text-balance">{certification.name}</h3>
              <p className="mt-3 stamp text-ink-muted">
                {certification.issuer} · {certification.code}
              </p>
              <p className="mt-4 mb-6 max-w-[60ch] text-base leading-relaxed text-pretty text-ink-muted">{certification.description}</p>
              <div className="mt-auto flex flex-wrap items-end justify-between gap-4 border-t-2 border-ink pt-4">
                <div>
                  <p className="stamp text-ink-muted">
                    Issued {certification.issued} · Valid through {certification.expires}
                  </p>
                </div>
                <a
                  href={certification.url}
                  target="_blank"
                  rel="noreferrer"
                  className="-my-2 inline-flex min-h-11 items-center gap-1 text-[0.8125rem] font-bold text-signal-text underline-offset-4 hover:underline"
                >
                  Verify on Credly
                  <ArrowTopRightIcon aria-hidden />
                </a>
              </div>
            </div>
          </article>

          <article ref={educationRef} className="relative border-2 border-on-chassis/30 bg-chassis-2">
            <PlateHeader icon={legend.studied} className="border-on-chassis/25 text-on-chassis-muted">
              Education
            </PlateHeader>
            <div className="p-6 sm:p-8">
              <h3 className="font-wide text-2xl leading-[1.05] font-extrabold tracking-[-0.02em] text-balance">{education.school}</h3>
              <p className="mt-2 text-on-chassis-muted">
                {education.degree} · {education.location}
              </p>
              <p className="mt-1.5 stamp text-on-chassis-subtle">{education.graduated}</p>

              <Accordion.Root className="mt-6 border-t-2 border-on-chassis/30">
                <CourseItem title="Relevant coursework">
                  <InlineList tone="chassis" mono={false} items={education.coursework} />
                </CourseItem>
                {education.highlights.map((h) => (
                  <CourseItem key={h.course} title={h.course}>
                    <ul className="space-y-2">
                      {h.bullets.map((b) => (
                        <li key={b.slice(0, 32)} className="flex gap-3 text-base leading-relaxed text-pretty text-on-chassis-muted">
                          <span aria-hidden className="mt-[0.55em] size-1.5 shrink-0 bg-on-chassis/50" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </CourseItem>
                ))}
              </Accordion.Root>
            </div>
          </article>
        </div>
      </div>
    </Section>
  );
}

function CourseItem({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Accordion.Item className="border-b border-on-chassis/20">
      <Accordion.Header>
        <Accordion.Trigger className="group flex w-full items-center justify-between gap-4 py-3.5 text-left font-semibold hover:text-signal-ink focus-visible:text-signal-ink focus-visible:outline-2 focus-visible:outline-signal-text focus-visible:outline-offset-2">
          {title}
          <PlusIcon
            aria-hidden
            className="shrink-0 text-on-chassis-subtle transition-transform duration-300 ease-out-expo group-data-panel-open:rotate-45 group-data-panel-open:text-signal-ink"
          />
        </Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel
        data-collapsible-panel
        className="h-[var(--accordion-panel-height)] overflow-hidden transition-[height] duration-300 ease-out-expo data-ending-style:h-0 data-starting-style:h-0"
      >
        <div className="pb-4">{children}</div>
      </Accordion.Panel>
    </Accordion.Item>
  );
}

/** A plate's ruled header, as on a project plate: a 2px rule beneath the category stamped in mono. */
function PlateHeader({
  icon: Icon,
  className,
  children,
}: {
  icon: (typeof legend)[keyof typeof legend];
  className?: string;
  children: ReactNode;
}) {
  return (
    <header className={cn('flex items-center gap-3 border-b-2 px-6 py-2.5 sm:px-8', className)}>
      <p className="flex items-center gap-1.5 stamp">
        <Icon aria-hidden className="size-3 shrink-0" />
        {children}
      </p>
    </header>
  );
}
