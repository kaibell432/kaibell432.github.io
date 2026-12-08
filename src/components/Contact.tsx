import { useState } from 'react';
import { Toast } from '@base-ui/react/toast';
import {
  CheckIcon,
  CopyIcon,
  EnvelopeClosedIcon,
  GitHubLogoIcon,
  LinkedInLogoIcon,
} from '@radix-ui/react-icons';
import { profile } from '../content';
import { useHeightVar } from '../hooks';
import { TopoBackground } from './TopoBackground';
import { button, Section } from './ui';

const contactLink =
  'inline-flex items-center gap-2 rounded-md text-small font-semibold text-on-main-muted underline-offset-4 transition-colors duration-150 hover:text-on-main hover:underline';

export function Contact() {
  const toast = Toast.useToastManager();
  const [copied, setCopied] = useState(false);
  // The backdrop fills the section, so its height is the band's: Skills lays its TerrainSeam out on it.
  const backdropRef = useHeightVar<HTMLDivElement>('--contact-h');

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
      toast.add({ title: 'Email copied', description: profile.email });
    } catch {
      toast.add({ title: 'Couldn’t copy automatically', description: profile.email });
    }
  }

  return (
    <Section
      id="contact"
      tone="dark"
      title="Let’s talk."
      intro="Whether it’s a role, a project, or a question about something on this page, email is the best way to reach me."
      className="overflow-hidden"
      backdrop={
        // Contours reach the top edge (faintly) so they meet the ink ones coming down from Skills.
        <div
          ref={backdropRef}
          aria-hidden
          className="deco absolute inset-0 opacity-70 [mask-image:linear-gradient(to_bottom,rgb(0_0_0/0.4),black_45%)]"
        >
          <TopoBackground />
        </div>
      }
    >
      {/* The address is the headline; one action sends mail, copying and the profiles are plain links. */}
      <a
        href={`mailto:${profile.email}`}
        className="block w-fit max-w-full rounded-md text-heading font-bold break-all text-on-main decoration-accent decoration-2 underline-offset-[6px] font-stretch-semi-expanded hover:underline"
      >
        {profile.email}
      </a>

      <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
        <a href={`mailto:${profile.email}`} className={button.primary}>
          <EnvelopeClosedIcon aria-hidden />
          Email me
        </a>
        <button type="button" onClick={copyEmail} className={contactLink} aria-live="polite">
          {copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
          {copied ? 'Copied' : 'Copy'}
        </button>
        <a href={profile.linkedin} target="_blank" rel="noreferrer" className={contactLink}>
          <LinkedInLogoIcon aria-hidden />
          LinkedIn
        </a>
        <a href={profile.github} target="_blank" rel="noreferrer" className={contactLink}>
          <GitHubLogoIcon aria-hidden />
          GitHub
        </a>
      </div>
    </Section>
  );
}
