import { useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { ArrowTopRightIcon, Cross1Icon, FileTextIcon, LockClosedIcon, PlusIcon } from '@radix-ui/react-icons';
import { projects, type Project, type ProjectLink as ProjectLinkData } from '../content';
import { useActiveSection, useReveal } from '../hooks';
import { button, cn, InlineList, Section } from './ui';
import { ViewerLink, viewableFromHref } from './Viewer';

const PROJECT_IDS = projects.map((p) => `project-${p.id}`);

/**
 * Projects as a manifest: the index holds in the margin and marks the plate
 * you are reading; each project is a plate (black for KBR work, bone otherwise).
 */
export function Projects() {
  const active = useActiveSection(PROJECT_IDS, { rootMargin: '-20% 0px -65% 0px' });

  return (
    <Section
      id="projects"
      label="Projects"
      title="Things I’ve built."
      tone="bone"
    >
      <div className="grid grid-cols-1 gap-x-8 lg:grid-cols-[12rem_minmax(0,1fr)]">
        <nav aria-label="Project index" className="hidden lg:block">
          <ol className="sticky top-24 border-t-2 border-ink">
            {projects.map((p) => {
              const on = active === `project-${p.id}`;
              return (
                <li key={p.id} className="border-b border-ink/25">
                  <a
                    href={`#project-${p.id}`}
                    aria-current={on ? 'location' : undefined}
                    className={cn(
                      'flex gap-2.5 py-2.5 text-[0.8125rem] leading-snug font-semibold transition-colors duration-200 hover:text-ink',
                      on ? 'text-ink' : 'text-ink-muted',
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        'mt-[0.35em] size-2 shrink-0 transition-[background-color,scale] duration-300 ease-out-expo',
                        on ? 'scale-125 bg-signal' : 'bg-ink/30',
                      )}
                    />
                    <span>{p.title}</span>
                  </a>
                </li>
              );
            })}
          </ol>
        </nav>

        <ol className="space-y-8">
          {projects.map((p) => (
            <ProjectPlate key={p.id} project={p} />
          ))}
        </ol>
      </div>
    </Section>
  );
}

function ProjectPlate({ project: p }: { project: Project }) {
  const ref = useReveal<HTMLLIElement>();
  const [open, setOpen] = useState(false);
  const kbr = p.kind === 'work';

  return (
    <li ref={ref} id={`project-${p.id}`} className="reveal scroll-mt-24">
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <article
          onClick={(e) => {
            const target = e.target as Element | null;
            if (target?.closest('a, button') || window.getSelection()?.toString()) return;
            setOpen(true);
          }}
          className={cn(
            'rise group relative cursor-pointer border-2 transition-[translate,box-shadow] duration-200 ease-out-expo hover:keyline',
            kbr
              ? 'border-chassis bg-chassis text-on-chassis [--keyline:var(--color-signal)]'
              : 'border-ink bg-bone-2 text-ink [--keyline:var(--color-signal)]',
          )}
        >
          <header
            className={cn(
              'flex items-center justify-between gap-4 border-b-2 px-6 py-2.5 sm:px-8',
              kbr ? 'border-on-chassis/25' : 'border-ink',
            )}
          >
            <p className="flex min-w-0 items-center gap-3 stamp">
              <span className={cn('flex items-center gap-1.5 truncate', kbr ? 'text-on-chassis-muted' : 'text-ink-muted')}>
                {kbr ? <LockClosedIcon aria-hidden className="size-3 shrink-0" /> : null}
                {[p.context, p.year].filter(Boolean).join(' · ')}
              </span>
            </p>
          </header>

          <div className="p-6 sm:p-8">
            <div className="flex min-w-0 flex-col">
              <h3 className="font-wide text-[1.65rem] leading-[1.02] font-extrabold tracking-[-0.025em] text-balance sm:text-[2.1rem]">
                {p.title}
              </h3>
              <p className={cn('mt-4 max-w-[62ch] leading-relaxed text-pretty', kbr ? 'text-on-chassis-muted' : 'text-ink-muted')}>
                {p.summary}
              </p>
              <InlineList className="mt-5" label="Built with" tone={kbr ? 'chassis' : 'bone'} signal={kbr} items={p.stack} />

              <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-2 pt-7">
                <Dialog.Trigger
                  className={cn(
                    'inline-flex min-h-11 items-center gap-2 font-display text-[0.8125rem] font-bold tracking-[0.04em] uppercase [font-stretch:120%] focus-visible:outline-2 focus-visible:outline-offset-2',
                    kbr ? 'text-signal-ink focus-visible:outline-signal-ink' : 'text-signal-text focus-visible:outline-signal',
                  )}
                >
                  <PlusIcon aria-hidden className="transition-transform duration-300 ease-out-expo group-hover:rotate-90" />
                  {kbr ? 'How it works' : 'Read more'}
                  <span className="sr-only"> about {p.title}</span>
                </Dialog.Trigger>
                {p.links?.map((link) => (
                  <ProjectLink
                    key={link.href}
                    link={link}
                    title={p.title}
                    className={cn(
                      'inline-flex min-h-11 items-center gap-1 text-[0.8125rem] font-semibold underline-offset-4 hover:underline',
                      kbr ? 'text-on-chassis' : 'text-ink',
                    )}
                  />
                ))}
              </div>
            </div>

          </div>
        </article>

        <ProjectDialog project={p} />
      </Dialog.Root>
    </li>
  );
}

function ProjectDialog({ project: p }: { project: Project }) {
  const Icon = p.icon;
  return (
    <Dialog.Portal>
      <Dialog.Backdrop className="fixed inset-0 supports-[-webkit-touch-callout:none]:absolute bg-chassis/75 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
      <Dialog.Viewport className="fixed inset-0 grid place-items-end overflow-y-auto sm:place-items-center sm:p-6">
        <Dialog.Popup className="relative w-full max-w-xl border-2 border-ink bg-bone text-ink transition-[translate,opacity,clip-path] duration-300 ease-out-expo data-ending-style:translate-y-6 data-ending-style:opacity-0 data-starting-style:translate-y-6 data-starting-style:opacity-0 sm:data-starting-style:translate-y-0 sm:data-starting-style:[clip-path:inset(0_0_100%_0)] sm:data-ending-style:translate-y-0">
          <header className="flex items-center justify-between gap-4 border-b-2 border-ink py-2 pr-2 pl-6 stamp">
            <span className="flex items-center gap-3">
              {[p.context, p.year].filter(Boolean).join(' · ')}
            </span>
            <Dialog.Close aria-label="Close" className="grid size-11 place-items-center hover:text-signal">
              <Cross1Icon aria-hidden />
            </Dialog.Close>
          </header>

          <div className="p-6 sm:p-8">
            <Icon aria-hidden className="size-6" />
            <Dialog.Title className="mt-4 font-wide text-2xl leading-tight font-extrabold tracking-[-0.02em] sm:text-3xl">
              {p.title}
            </Dialog.Title>
            <Dialog.Description className="mt-3 leading-relaxed text-pretty text-ink-muted">{p.summary}</Dialog.Description>

            <ul className="mt-6 space-y-3 border-t-2 border-ink pt-6">
              {p.details.map((d) => (
                <li key={d.slice(0, 32)} className="flex gap-3 leading-relaxed text-pretty">
                  <span aria-hidden className={cn('mt-[0.6em] size-1.5 shrink-0', p.kind === 'work' ? 'bg-signal' : 'bg-ink')} />
                  <span>{d}</span>
                </li>
              ))}
            </ul>

            <InlineList className="mt-6" label="Built with" items={p.stack} />

            {p.note ? (
              <p className="mt-6 flex items-start gap-2.5 border border-ink/30 bg-bone-2 p-3.5 text-[0.8125rem] text-ink-muted">
                <LockClosedIcon aria-hidden className="mt-0.5 shrink-0" />
                {p.note}
              </p>
            ) : null}

            {p.links?.length ? (
              <div className="mt-7 flex flex-wrap gap-3">
                {p.links.map((link, i) => (
                  <ProjectLink key={link.href} link={link} title={p.title} className={i === 0 ? button.primaryOnBone : button.ghostBone} />
                ))}
              </div>
            ) : null}
          </div>
        </Dialog.Popup>
      </Dialog.Viewport>
    </Dialog.Portal>
  );
}

/** A project link: PDFs open in the on-page viewer, everything else in a new tab. */
function ProjectLink({ link, title, className }: { link: ProjectLinkData; title: string; className: string }) {
  const viewable = viewableFromHref(link.href, title);
  if (viewable) {
    return (
      <ViewerLink item={viewable} className={className}>
        {link.label}
        <FileTextIcon aria-hidden className="size-3.5" />
      </ViewerLink>
    );
  }
  return (
    <a href={link.href} target="_blank" rel="noreferrer" className={className}>
      {link.label}
      <ArrowTopRightIcon aria-hidden className="size-3.5" />
    </a>
  );
}
