import { about, facts } from '../content';
import { SURVEY_MARGIN, useReveal } from '../hooks';
import { Portrait } from './Portrait';
import { TerrainSeam } from './TopoBackground';
import { InlineList, Section } from './ui';

export function About() {
  const focusRef = useReveal<HTMLUListElement>(SURVEY_MARGIN);

  return (
    <Section id="about" title={about.title} edge="start" seam={<TerrainSeam band="hero" edge="top" />}>
      {/* Portrait and story share a row of matched height: the portrait fills its column (padded so the
          reticle stays inside), the story keeps its 65ch measure. The facts run as one full-width row under both. */}
      <div className="grid items-center gap-14 lg:grid-cols-[minmax(16rem,1fr)_minmax(0,65ch)] lg:gap-16">
        <div className="flex justify-center px-7">
          <Portrait className="size-52 sm:size-60 lg:aspect-square lg:size-auto lg:w-full lg:max-w-[32rem]" />
        </div>
        <div className="space-y-6 text-body text-pretty text-ink/90">
          {about.paragraphs.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
        </div>
      </div>

      <dl className="mt-14 grid gap-x-10 gap-y-5 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4">
        {facts.map((fact) => (
          <div key={fact.label} className="border-t border-black/[0.08] pt-3">
            <dt className="flex items-center gap-2 text-small text-muted">
              <fact.icon aria-hidden className="size-3.5 shrink-0 text-accent-ink" />
              {fact.label}
            </dt>
            <dd className="mt-1 text-body font-semibold text-pretty">{fact.value}</dd>
          </div>
        ))}
      </dl>

      <ul ref={focusRef} className="survey-cols survey-cols-1 reveal mt-10 grid rounded-xl bg-white ring-1 ring-black/[0.08] sm:grid-cols-2 sm:survey-cols-2 lg:mt-12 lg:grid-cols-4 lg:survey-cols-4">
        {about.focus.map(({ icon: Icon, title, body }) => (
          <li key={title} className="p-6">
            <Icon aria-hidden className="size-5 text-accent-ink" />
            <h3 className="mt-4 text-body font-semibold">{title}</h3>
            <p className="mt-1.5 text-body text-pretty text-muted">{body}</p>
          </li>
        ))}
      </ul>

      <div className="mt-8 flex flex-wrap items-baseline gap-x-5 gap-y-2">
        <h3 className="text-body font-semibold">Off the clock</h3>
        <InlineList size="body" items={about.hobbies} />
      </div>
    </Section>
  );
}
