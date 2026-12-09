import type { CSSProperties } from 'react';
import { experience, legend, type Job } from '../content';
import { useReveal } from '../hooks';
import { TopoBackground } from './TopoBackground';
import { cn, InlineList, Section } from './ui';

/** The years a job spans, from its oldest role's start to its newest role's end. */
function span(job: Job) {
  const year = (s: string) => s.match(/\d{4}/)?.[0];
  const first = year(job.roles[job.roles.length - 1]!.start);
  const last = job.roles[0]!.end === 'Present' ? null : year(job.roles[0]!.end);
  return !last || last === first ? first : `${first}–${last.slice(2)}`;
}

/** Experience as a service record: ruled rows, the years stamped large in the margin and held while you read. */
export function Experience() {
  return (
    <Section
      id="experience"
      label="Experience"
      title="Two jobs, one pipeline."
      intro="At KBR I build the software. Before that, at Enabled Intelligence, I labeled and quality-checked the kind of geospatial data it works with."
      backdrop={
        <>
          <TopoBackground terrain="record" className="opacity-70" />
        </>
      }
    >
      <ol className="border-t-2 border-on-chassis">
        {experience.map((job) => (
          <JobRow key={job.company} job={job} />
        ))}
      </ol>
    </Section>
  );
}

function JobRow({ job }: { job: Job }) {
  const ref = useReveal<HTMLLIElement>();
  const now = job.current;

  return (
    <li ref={ref} className="reveal grid grid-cols-1 gap-x-8 border-b-2 border-on-chassis/25 py-8 sm:py-10 lg:grid-cols-[12rem_minmax(0,1fr)]">
      {/* The years, held in the margin while the row scrolls past. */}
      <div className="mb-5 lg:mb-0">
        <div className="lg:sticky lg:top-24">
          <p
            className={cn(
              'stamp-in font-condensed leading-[0.85] font-black tracking-[-0.02em] whitespace-nowrap',
              (span(job)?.length ?? 0) > 4 ? 'text-5xl sm:text-[3.4rem]' : 'text-6xl sm:text-7xl',
            )}
          >
            {span(job)}
          </p>
          {now ? (
            <p className="mt-3 inline-flex items-center gap-1.5 bg-signal px-2 py-1 stamp text-on-signal">
              <legend.now aria-hidden className="size-3 shrink-0" />
              Current
            </p>
          ) : null}
        </div>
      </div>

      <article className="min-w-0">
        <header className="rise flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h3 className="font-wide text-2xl leading-tight font-extrabold tracking-[-0.02em] text-balance sm:text-[2rem]">{job.company}</h3>
          {job.detail || job.location ? (
            <p className="stamp text-on-chassis-muted">{[job.detail, job.location].filter(Boolean).join(' · ')}</p>
          ) : null}
        </header>

        <div className="mt-6">
          {job.roles.map((role, r) => (
            <section
              key={role.title}
              style={{ '--d': `${120 + r * 140}ms` } as CSSProperties}
              className="rise grid grid-cols-1 gap-x-8 gap-y-3 border-t border-on-chassis/20 py-5 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]"
            >
              <div>
                <h4 className="font-display text-lg leading-snug font-bold [font-stretch:115%]">{role.title}</h4>
                <p className="mt-1.5 stamp text-on-chassis-subtle">
                  {role.start} – {role.end}
                </p>
              </div>
              <ul className="max-w-[68ch] space-y-2.5">
                {role.bullets.map((b) => (
                  <li key={b.slice(0, 32)} className="flex gap-3 leading-relaxed text-pretty text-on-chassis-muted">
                    <span aria-hidden className={cn('mt-[0.6em] size-1.5 shrink-0', now ? 'bg-signal' : 'bg-on-chassis/50')} />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        {job.stack ? (
          <InlineList tone="chassis" signal={now} className="rise mt-2 border-t border-on-chassis/20 pt-4" label="Technologies and focus areas" items={job.stack} />
        ) : null}
      </article>
    </li>
  );
}
