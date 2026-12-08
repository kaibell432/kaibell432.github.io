import { about, facts } from '../content';
import { Portrait } from './Portrait';
import { TerrainSeam } from './TopoBackground';
import { InlineList, Section } from './ui';

export function About() {
  return (
    <Section id="about" title={about.title} edge="start" seam={<TerrainSeam band="hero" edge="top" />}>
      {/* An identity row first: a small portrait beside the key facts, like the header of a field card. */}
      <div className="flex flex-col items-center gap-10 sm:flex-row sm:items-center lg:gap-14">
        <Portrait className="size-36 shrink-0 sm:ml-7 lg:size-40" />
        <dl className="grid w-full gap-x-10 gap-y-5 min-[480px]:grid-cols-2 2xl:grid-cols-4">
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
      </div>

      {/* Then the story at its 65ch measure, with the focus areas filling the column beside it.
          The focus list stretches to the story's height so the two columns end together. */}
      <div className="mt-14 grid gap-12 lg:mt-16 lg:grid-cols-[minmax(0,65ch)_minmax(18rem,1fr)] lg:gap-16">
        <div>
          <div className="space-y-6 text-body text-pretty text-ink/90">
            {about.paragraphs.map((p) => (
              <p key={p.slice(0, 24)}>{p}</p>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap items-baseline gap-x-5 gap-y-2">
            <h3 className="text-body font-semibold">Off the clock</h3>
            <InlineList size="body" items={about.hobbies} />
          </div>
        </div>

        <ul className="flex flex-col divide-y divide-black/[0.08] border-y border-black/[0.08] lg:justify-between">
          {about.focus.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex flex-1 gap-4 py-5">
              <Icon aria-hidden className="mt-1 size-5 shrink-0 text-accent-ink" />
              <div>
                <h3 className="text-body font-semibold">{title}</h3>
                <p className="mt-1 text-body text-pretty text-muted">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
