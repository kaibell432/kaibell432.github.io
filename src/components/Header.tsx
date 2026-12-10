import { useRef, useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import {
  Cross1Icon,
  EnvelopeClosedIcon,
  FileTextIcon,
  GitHubLogoIcon,
  HamburgerMenuIcon,
  LinkedInLogoIcon,
} from '@radix-ui/react-icons';
import { profile } from '../content';
import { useActiveSection } from '../hooks';
import { StarMark } from './StarMark';
import { button, cn } from './ui';
import { ViewerLink } from './Viewer';

const NAV = [
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'skills', label: 'Skills' },
  { id: 'contact', label: 'Contact' },
] as const;

const NAV_IDS = NAV.map((item) => item.id);

/** A solid chassis bar: no blur, so it costs nothing over the globe. */
export function Header() {
  const active = useActiveSection(NAV_IDS, { bottomId: 'contact' });
  const [menuOpen, setMenuOpen] = useState(false);
  const skipReturnFocusRef = useRef(false);

  return (
    <header className="fixed inset-x-0 top-0 z-40 h-14 border-b-2 border-on-chassis/15 bg-chassis text-on-chassis">
      <div className="container-site container-hero flex h-full items-center justify-between gap-6">
        <a href="#top" className="group flex items-center gap-2.5" aria-label="Kai Bell, back to top">
          <StarMark className="w-5 transition-transform duration-500 ease-out-expo group-hover:rotate-90" />
          <span className="font-wide text-[0.95rem] font-black tracking-[-0.01em] uppercase">Kai Bell</span>
        </a>

        <div className="flex items-center gap-2">
          <nav aria-label="Primary" className="mr-2 hidden md:block">
            <ul className="flex items-center">
              {NAV.map((item) => {
                const current = active === item.id;
                return (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      aria-current={current ? 'location' : undefined}
                      className={cn(
                        'relative flex h-14 items-baseline gap-1.5 px-2.5 pt-[1.15rem] lg:px-3 stamp [--text-stamp:0.8125rem] transition-colors duration-150 hover:text-on-chassis',
                        "after:absolute after:inset-x-2.5 after:bottom-[-2px] lg:after:inset-x-3 after:h-[3px] after:origin-left after:bg-signal after:transition-transform after:duration-300 after:ease-out-expo after:content-['']",
                        current ? 'text-on-chassis after:scale-x-100' : 'text-on-chassis-muted after:scale-x-0',
                      )}
                    >
                      {item.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>

          {profile.resumeUrl ? (
            <ViewerLink item={{ kind: 'pdf', title: 'Résumé', src: profile.resumeUrl }} className={cn(button.primaryCompact, 'inline-flex')}>
              <FileTextIcon aria-hidden />
              Résumé
            </ViewerLink>
          ) : null}

          <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
            <Dialog.Trigger
              aria-label="Open menu"
              className="-mr-2 grid size-11 place-items-center text-on-chassis hover:text-signal-ink md:hidden"
            >
              <HamburgerMenuIcon aria-hidden className="size-5" />
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Backdrop className="fixed inset-0 supports-[-webkit-touch-callout:none]:absolute bg-chassis/70 transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0" />
              <Dialog.Popup
                finalFocus={() => {
                  const skip = skipReturnFocusRef.current;
                  skipReturnFocusRef.current = false;
                  return skip ? false : true;
                }}
                className="fixed inset-y-0 right-0 flex w-[min(22rem,88vw)] flex-col border-l-2 border-on-chassis bg-chassis px-6 pt-3 pb-8 text-on-chassis transition-transform duration-300 ease-out-expo data-ending-style:translate-x-full data-starting-style:translate-x-full"
              >
                <div className="flex h-12 items-center justify-between">
                  <Dialog.Title className="stamp text-on-chassis-subtle">Menu</Dialog.Title>
                  <Dialog.Close aria-label="Close menu" className="-mr-2 grid size-11 place-items-center hover:text-signal-ink">
                    <Cross1Icon aria-hidden className="size-4" />
                  </Dialog.Close>
                </div>

                <nav aria-label="Mobile" className="mt-6 border-t-2 border-on-chassis">
                  <ul>
                    {NAV.map((item) => (
                      <li key={item.id} className="border-b border-on-chassis/15">
                        <a
                          href={`#${item.id}`}
                          onClick={() => {
                            skipReturnFocusRef.current = true;
                            setMenuOpen(false);
                          }}
                          aria-current={active === item.id ? 'location' : undefined}
                          className="flex items-baseline gap-4 py-4 font-wide text-2xl font-extrabold uppercase aria-[current]:text-signal-ink"
                        >
                          {item.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>

                <div className="mt-auto space-y-4">
                  <a href={`mailto:${profile.email}`} className={cn(button.bone, 'w-full')}>
                    <EnvelopeClosedIcon aria-hidden />
                    Email me
                  </a>
                  <div className="flex gap-2">
                    <a href={profile.github} target="_blank" rel="noreferrer" aria-label="GitHub" className="grid size-12 place-items-center border-2 border-on-chassis/25 hover:border-on-chassis">
                      <GitHubLogoIcon aria-hidden className="size-5" />
                    </a>
                    <a href={profile.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn" className="grid size-12 place-items-center border-2 border-on-chassis/25 hover:border-on-chassis">
                      <LinkedInLogoIcon aria-hidden className="size-5" />
                    </a>
                  </div>
                </div>
              </Dialog.Popup>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </div>
    </header>
  );
}
