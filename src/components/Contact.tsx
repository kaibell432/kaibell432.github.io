import { useEffect, useMemo, useRef, useState, Suspense } from 'react';
import { StaticRadialGradient } from './shaders/lazy';
import { Button } from '@base-ui/react/button';
import { Toast } from '@base-ui/react/toast';
import { CheckIcon, CopyIcon, EnvelopeClosedIcon, FileTextIcon, GitHubLogoIcon, LinkedInLogoIcon } from '@radix-ui/react-icons';
import { profile } from '../content';
import { useReveal } from '../hooks';
import { token, toHex, useShaderGate } from './shaders/gate';
import { StarMark } from './StarMark';
import { ViewerLink } from './Viewer';
import { button, cn } from './ui';

export function Contact() {
  const toast = Toast.useToastManager();
  const [copied, setCopied] = useState(false);
  const headerRef = useReveal<HTMLDivElement>();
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
    <section id="contact" aria-labelledby="contact-label contact-title" className="relative overflow-hidden bg-bone py-12 text-ink sm:py-16">
      <div aria-hidden className="deco survey pointer-events-none absolute inset-0" />
      <div className="container-site relative">
        <div ref={headerRef} className="reveal">
          <div className="rule-draw h-0.5 bg-ink" />
        </div>

        <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-6 lg:grid-cols-[12rem_minmax(0,1fr)]">
          {/* Kai's star signs off the page beside the contact block. */}
          <div className="flex flex-col items-start">
            <p id="contact-label" className="stamp text-ink-muted lg:pt-1.5">
              Contact
            </p>
            <div ref={signRef} aria-hidden className="reveal mt-5 hidden lg:block">
              <StarMark tail={4.2} className="sign-off ml-4 w-14" />
            </div>
          </div>

          <div className="min-w-0 grid grid-cols-1 items-start gap-7 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] lg:gap-10">
            <div className="min-w-0">
              <h2
                id="contact-title"
                className="font-wide text-[1.85rem] leading-[1.02] font-extrabold tracking-[-0.03em] text-balance sm:text-4xl lg:text-[2.5rem]"
              >
                Got a project in mind?
              </h2>
              <p className="mt-3 max-w-[44ch] text-base leading-relaxed text-pretty text-ink-muted">
                I’m always up for freelance or collaborative work, or for talking through a front-end or geospatial data problem. Email is the best way to reach me.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                {profile.resumeUrl ? (
                  <ViewerLink item={{ kind: 'pdf', title: 'Résumé', src: profile.resumeUrl }} className={button.ghostBone}>
                    <FileTextIcon aria-hidden />
                    Résumé
                  </ViewerLink>
                ) : null}
                <a href={profile.linkedin} target="_blank" rel="noreferrer" className={button.ghostBone}>
                  <LinkedInLogoIcon aria-hidden />
                  LinkedIn
                </a>
                <a href={profile.github} target="_blank" rel="noreferrer" className={button.ghostBone}>
                  <GitHubLogoIcon aria-hidden />
                  GitHub
                </a>
              </div>
            </div>

            {/* The address plate: the signal's one full field on the page. */}
            {/*
              The plate's field is a Paper StaticRadialGradient: the signal blue with the red
              burning in from the bottom-right corner, grained. The shader sits behind the text
              (isolate + -z-10); the .signal-plate CSS gradient underneath is what shows before it
              mounts and when WebGL is unavailable.
            */}
            <div ref={plateRef} className="@container signal-plate relative isolate border-2 border-ink p-5 text-on-signal sm:p-6">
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
              <div className="flex items-center justify-between gap-4 border-b-2 border-on-signal/40 pb-2 stamp">
                <span>Email</span>
              </div>
              <a
                href={`mailto:${profile.email}`}
                className="mt-4 block font-wide text-[clamp(1.15rem,6cqi,1.85rem)] leading-[1.08] font-black tracking-[-0.03em] [overflow-wrap:anywhere] decoration-3 underline-offset-[0.14em] hover:underline focus-visible:underline focus-visible:outline-2 focus-visible:outline-on-signal focus-visible:outline-offset-4"
              >
                {profile.email.split('@')[0]}@<wbr />
                {profile.email.split('@')[1]}
              </a>
              <div className="mt-5 flex flex-wrap gap-3">
                <a href={`mailto:${profile.email}`} className={cn(button.bone, '[--keyline:var(--color-ink)]')}>
                  <EnvelopeClosedIcon aria-hidden />
                  Email me
                </a>
                <Button
                  onClick={copyEmail}
                  className={cn(button.ghostChassis, 'border-on-signal/60 text-on-signal hover:border-on-signal [--keyline:var(--color-ink)]')}
                >
                  {copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
                  {/* The toast announces the copy; the label only changes for sighted users. */}
                  <span className="inline-grid place-items-center">
                    <span aria-hidden={copied || undefined} className={cn('[grid-area:1/1]', copied && 'invisible')}>
                      Copy address
                    </span>
                    <span aria-hidden={!copied || undefined} className={cn('[grid-area:1/1]', !copied && 'invisible')}>
                      Copied
                    </span>
                  </span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
