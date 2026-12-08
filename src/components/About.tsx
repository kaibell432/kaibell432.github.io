import { FileTextIcon } from '@radix-ui/react-icons';
import { about, facts, profile } from '../content';
import { ViewerLink } from './Viewer';
import { Portrait } from './Portrait';
import { TerrainSeam } from './TopoBackground';
import { button, cn, InlineList, Section } from './ui';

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

      {/* Then a two-by-two grid: the story (65ch) beside the focus areas, and under them the hobbies beside the
          résumé prompt, so both bottom dividers line up. From 1780px the focus column is wide enough (36rem+) to
          pair the focus areas up, and their rows stretch to the story's height. */}
      <div className="mt-14 grid gap-10 lg:mt-16 lg:grid-cols-[minmax(0,65ch)_minmax(18rem,1fr)] lg:gap-x-16">
        <div className="space-y-6 text-body text-pretty text-ink/90">
          {about.paragraphs.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
        </div>

        <ul className="grid gap-x-10 min-[1780px]:auto-rows-fr min-[1780px]:grid-cols-2">
          {about.focus.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex gap-4 border-t border-black/[0.08] py-5">
              <Icon aria-hidden className="mt-1 size-5 shrink-0 text-accent-ink" />
              <div>
                <h3 className="text-body font-semibold">{title}</h3>
                <p className="mt-1 text-body text-pretty text-muted">{body}</p>
              </div>
            </li>
          ))}
        </ul>

        <Hobbies />
        <ResumePrompt />
      </div>
    </Section>
  );
}

function Hobbies({ className }: { className?: string }) {
  return (
    <div className={cn('border-t border-black/[0.08] pt-5', className)}>
      <h3 className="text-body font-semibold">Off the clock</h3>
      <InlineList size="body" items={about.hobbies} className="mt-1" />
    </div>
  );
}

/** The section's one action. It closes the focus column on wide screens, where the paired focus areas leave room under them. */
function ResumePrompt({ className }: { className?: string }) {
  if (!profile.resumeUrl) return null;
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-black/[0.08] pt-5', className)}>
      <p className="text-body text-muted">The full history, with dates, is in my résumé.</p>
      <ViewerLink item={{ kind: 'pdf', title: 'Résumé', src: profile.resumeUrl }} className={button.primary}>
        <FileTextIcon aria-hidden />
        Résumé
      </ViewerLink>
    </div>
  );
}
