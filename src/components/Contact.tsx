import { useEffect, useMemo, useRef, useState, Suspense } from 'react';
import { StaticRadialGradient } from './shaders/lazy';
import { Button } from '@base-ui/react/button';
import { Toast } from '@base-ui/react/toast';
import { CheckIcon, CopyIcon, EnvelopeClosedIcon, FileTextIcon, GitHubLogoIcon, LinkedInLogoIcon } from '@radix-ui/react-icons';
import { profile } from '../content';
import { useReveal } from '../hooks';
import { token, toHex, useShaderGate } from './shaders/gate';
import { StarMark } from './StarMark';
import { TopoBackground } from './TopoBackground';
import { ViewerLink } from './Viewer';
import { button, cn, Section } from './ui';

export function Contact() {
  const toast = Toast.useToastManager();
  const [copied, setCopied] = useState(false);
  const signRef = useReveal<HTMLDivElement>();
  const copiedTimer = useRef<number | undefined>(undefined);
  const [plateRef, plateState, tier] = useShaderGate<HTMLDivElement>();

  // The plate's colours, resolved from the theme tokens once the shader is due to mount.
  const plateColors = useMemo(() => {
    if (plateState !== 'live') return null;
    const signal = token.signal();
    // Rim to core: mostly signal, then the steps (signal-deep, dark, star-deep) to the red in the corner it burns from, so red never blends into blue.
    return {
      back: toHex(signal),
      stops: [signal, signal, token.signalDeep(), token.dark(), token.starDeep(), token.star()].map(toHex),
    };
  }, [plateState]);

  useEffect(() => () => window.clearTimeout(copiedTimer.current), []);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      window.clearTimeout(copiedTimer.current);
      copiedTimer.current = window.setTimeout(() => setCopied(false), 2000);
      toast.add({ title: 'Email copied', description: profile.email });
    } catch {
      toast.add({ title: 'Couldn’t copy automatically', description: profile.email });
    }
  }

  return (
    <Section
      id="contact"
      label="Contact"
      title="Got a project in mind?"
      intro="I’m always up for freelance or collaborative work, or for talking through a front-end or geospatial data problem. Email is the best way to reach me."
      className="overflow-hidden pb-28 sm:pb-36"
      backdrop={
        <>
          <TopoBackground terrain="contact" />
        </>
      }
    >
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-x-8">
        {/* Kai's star signs off the page, its tail dropping past the last plate. */}
        <div ref={signRef} aria-hidden className="reveal relative hidden lg:block">
          <StarMark tail={7} className="sign-off ml-6 w-16" />
        </div>

        <div className="min-w-0">
          {/* The address plate: the signal's one full field on the page. */}
          {/*
            The plate's field is a Paper StaticRadialGradient: the signal blue with the red
            burning in from the bottom-right corner, grained. The shader sits behind the text
            (isolate + -z-10); the .signal-plate CSS gradient underneath is what shows before it
            mounts and when WebGL is unavailable.
          */}
          <div ref={plateRef} className="signal-plate relative isolate border-2 border-signal p-6 text-on-signal sm:p-8">
            {plateColors ? (
              <Suspense fallback={null}>
                <StaticRadialGradient
                  aria-hidden
                  className="pointer-events-none absolute inset-0 -z-10"
                  speed={0}
                  frame={0}
                  colorBack={plateColors.back}
                  colors={plateColors.stops}
                  fit="cover"
                  originX={1}
                  originY={1}
                  offsetX={0.5}
                  offsetY={0.5}
                  radius={1.9}
                  focalDistance={0}
                  falloff={0.15}
                  mixing={1}
                  distortion={0}
                  grainMixer={0.7}
                  grainOverlay={0}
                  minPixelRatio={1}
                  maxPixelCount={tier === 'high' ? 420_000 : 200_000}
                />
              </Suspense>
            ) : null}
            <div className="flex items-center justify-between gap-4 border-b-2 border-on-signal/40 pb-2.5 stamp">
              <span>Email</span>
            </div>
            <a
              href={`mailto:${profile.email}`}
              className="mt-6 block font-wide text-[clamp(1.5rem,5.2vw,3.6rem)] leading-[1] font-black tracking-[-0.035em] [overflow-wrap:anywhere] decoration-4 underline-offset-[0.14em] hover:underline focus-visible:underline focus-visible:outline-none"
            >
              {profile.email.split('@')[0]}@<wbr />
              {profile.email.split('@')[1]}
            </a>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={`mailto:${profile.email}`} className={cn(button.bone, '[--keyline:var(--color-chassis)]')}>
                <EnvelopeClosedIcon aria-hidden />
                Email me
              </a>
              <Button
                onClick={copyEmail}
                className={cn(button.ghostChassis, 'border-on-signal/60 text-on-signal hover:border-on-signal [--keyline:var(--color-chassis)]')}
              >
                {copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
                {/* The toast announces the copy; the label only changes for sighted users. */}
                <span>{copied ? 'Copied' : 'Copy address'}</span>
              </Button>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {profile.resumeUrl ? (
              <ViewerLink item={{ kind: 'pdf', title: 'Résumé', src: profile.resumeUrl }} className={button.ghostChassis}>
                <FileTextIcon aria-hidden />
                Résumé
              </ViewerLink>
            ) : null}
            <a href={profile.linkedin} target="_blank" rel="noreferrer" className={button.ghostChassis}>
              <LinkedInLogoIcon aria-hidden />
              LinkedIn
            </a>
            <a href={profile.github} target="_blank" rel="noreferrer" className={button.ghostChassis}>
              <GitHubLogoIcon aria-hidden />
              GitHub
            </a>
          </div>
        </div>
      </div>
    </Section>
  );
}
