import { ArrowUpIcon } from '@radix-ui/react-icons';
import { profile } from '../content';
import { StarMark } from './StarMark';

export function Footer() {
  return (
    <footer className="border-t-2 border-ink bg-chassis-2 text-on-chassis-subtle">
      <div aria-hidden className="signal-band h-1.5" />
      <div className="container-site flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2.5 stamp">
          <StarMark className="w-3.5" />© {new Date().getFullYear()} {profile.name}
        </p>
        <p className="stamp">Built with React, Base UI &amp; Tailwind CSS</p>
        <div className="flex items-center gap-6">
          <a href={`mailto:${profile.email}`} className="inline-flex min-h-11 items-center px-1 stamp hover:text-on-chassis">
            Email
          </a>
          <a href="#top" className="inline-flex min-h-11 items-center gap-1.5 px-1 stamp hover:text-on-chassis">
            Back to top
            <ArrowUpIcon aria-hidden />
          </a>
        </div>
      </div>
    </footer>
  );
}
