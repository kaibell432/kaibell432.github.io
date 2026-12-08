import { useEffect, useState } from 'react';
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
import { ThemePicker } from './ThemePicker';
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

/** True once the page has scrolled off its very top. */
function useScrolled() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  return scrolled;
}

export function Header() {
  const active = useActiveSection(NAV_IDS);
  const scrolled = useScrolled();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    // Borderless over the hero, which runs up behind it; once scrolled it gains its own surface and hairline.
    <header
      data-scrolled={scrolled || undefined}
      className="fixed inset-x-0 top-0 z-40 border-b border-transparent transition-[background-color,border-color] duration-200 ease-out-expo data-scrolled:border-on-main/10 data-scrolled:bg-main/90 data-scrolled:backdrop-blur-md"
    >
      <div className="container-site flex h-16 items-center justify-between gap-6">
        <a href="#top" className="flex items-center gap-2.5 rounded-md text-on-main" aria-label="Kai Bell, back to top">
          <Monogram />
          <span className="text-xl font-extrabold tracking-tight font-stretch-semi-expanded">Kai Bell</span>
        </a>

        <div className="flex items-center gap-1">
          <nav aria-label="Primary" className="mr-1 hidden md:block">
            <ul className="flex items-center">
              {NAV.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    data-active={active === item.id || undefined}
                    className="relative block rounded-md px-3 py-2 text-small text-on-main-muted transition-colors duration-150 after:absolute after:inset-x-3 after:-bottom-[14px] after:h-0.5 after:origin-left after:scale-x-0 after:bg-accent after:transition-transform after:duration-200 after:ease-out-expo hover:text-on-main data-active:text-on-main data-active:after:scale-x-100"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Dev tool only: tuning main and accent writes DESIGN.md. Dropped from production builds. */}
          {import.meta.env.DEV ? <ThemePicker /> : null}

          {profile.resumeUrl ? (
            <ViewerLink item={{ kind: 'pdf', title: 'Résumé', src: profile.resumeUrl }} className={cn(button.primaryCompact, 'ml-1 hidden md:inline-flex')}>
              <FileTextIcon aria-hidden />
              Résumé
            </ViewerLink>
          ) : null}

          <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
            <Dialog.Trigger
              aria-label="Open menu"
              className="-mr-2 grid size-11 place-items-center rounded-lg text-on-main hover:bg-on-main/10 md:hidden"
            >
              <HamburgerMenuIcon aria-hidden className="size-5" />
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Backdrop className="fixed inset-0 supports-[-webkit-touch-callout:none]:absolute bg-black/50 backdrop-blur-[2px] transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
              <Dialog.Popup className="fixed inset-y-0 right-0 flex w-[min(20rem,86vw)] flex-col bg-main px-6 pt-4 pb-8 text-on-main shadow-2xl ring-1 ring-on-main/10 transition-transform duration-240 ease-out-expo data-ending-style:translate-x-full data-starting-style:translate-x-full">
                <div className="flex h-12 items-center justify-between">
                  <Dialog.Title className="text-small font-semibold text-on-main-subtle">Menu</Dialog.Title>
                  <Dialog.Close
                    aria-label="Close menu"
                    className="-mr-2 grid size-11 place-items-center rounded-lg hover:bg-on-main/10"
                  >
                    <Cross1Icon aria-hidden className="size-4" />
                  </Dialog.Close>
                </div>

                <nav aria-label="Mobile" className="mt-6">
                  <ul className="space-y-1">
                    {NAV.map((item) => (
                      <li key={item.id}>
                        <a
                          href={`#${item.id}`}
                          onClick={() => setMenuOpen(false)}
                          data-active={active === item.id || undefined}
                          className="block rounded-lg px-2 py-3 text-heading font-semibold font-stretch-semi-expanded hover:bg-on-main/5 data-active:text-accent"
                        >
                          {item.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>

                <div className="mt-auto space-y-4">
                  {profile.resumeUrl ? (
                    <ViewerLink item={{ kind: 'pdf', title: 'Résumé', src: profile.resumeUrl }} className={cn(button.primary, 'w-full')}>
                      <FileTextIcon aria-hidden />
                      Résumé
                    </ViewerLink>
                  ) : null}
                  <div className="flex gap-2 border-t border-on-main/10 pt-4 text-on-main-muted">
                    <a href={profile.github} target="_blank" rel="noreferrer" aria-label="GitHub" className="grid size-11 place-items-center rounded-lg hover:bg-on-main/10 hover:text-on-main">
                      <GitHubLogoIcon aria-hidden className="size-5" />
                    </a>
                    <a href={profile.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn" className="grid size-11 place-items-center rounded-lg hover:bg-on-main/10 hover:text-on-main">
                      <LinkedInLogoIcon aria-hidden className="size-5" />
                    </a>
                    <a href={`mailto:${profile.email}`} aria-label="Email" className="grid size-11 place-items-center rounded-lg hover:bg-on-main/10 hover:text-on-main">
                      <EnvelopeClosedIcon aria-hidden className="size-5" />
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

function Monogram() {
  return (
    <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
      <rect width="32" height="32" rx="7" fill="var(--color-main-700)" />
      <path
        d="M7 11V7h4M21 7h4v4M25 21v4h-4M11 25H7v-4"
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth="2"
        strokeLinecap="square"
      />
      <path
        d="M12.5 10.5v11M12.5 16.5l6.5-6M14.8 14.3l4.7 7.2"
        fill="none"
        stroke="var(--color-on-main)"
        strokeWidth="2.4"
        strokeLinecap="square"
      />
    </svg>
  );
}
