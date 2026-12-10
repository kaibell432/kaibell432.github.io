import { useEffect, useRef, useState } from 'react';
import { cssRgb, themeRgb } from '../../themeColors';

/**
 * Shared plumbing for the Paper shader surfaces (hero sun and contact
 * plate). The page has at most three WebGL contexts: the globe plus these two.
 */

let supported: boolean | undefined;

/**
 * Whether a WebGL2 context can be made at all (Paper's shaders need WebGL2 and throw
 * when it's missing). Probed once, on a throwaway canvas whose context is released
 * straight away so it doesn't count against the budget.
 */
export function webglAvailable(): boolean {
  if (supported === undefined) {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      supported = gl !== null;
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      supported = false;
    }
  }
  return supported;
}

/** 'idle': not on screen yet. 'live': mount the shader. 'off': no WebGL (or the context was lost): show the CSS fallback. */
export type ShaderState = 'idle' | 'live' | 'off';

/**
 * Decides when a surface should mount its shader: never without WebGL, and not until
 * the element is within `rootMargin` of the viewport, so the contexts, the image
 * fetch and the first draw wait until the surface is about to be seen. If the browser
 * later reclaims the context, the state drops to 'off' and the fallback takes over.
 */
export function useShaderGate<T extends HTMLElement>(rootMargin = '320px') {
  const ref = useRef<T>(null);
  const [state, setState] = useState<ShaderState>(() => (webglAvailable() ? 'idle' : 'off'));

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // 'webglcontextlost' doesn't bubble, but a capturing listener on an ancestor still sees it.
    const onLost = () => setState('off');
    el.addEventListener('webglcontextlost', onLost, true);
    return () => el.removeEventListener('webglcontextlost', onLost, true);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (state !== 'idle' || !el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setState('live');
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setState('live');
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [state, rootMargin]);

  return [ref, state] as const;
}

export type Rgb = [number, number, number];

/** A theme colour as sRGB (see themeColors.ts); the fallbacks are the sRGB renderings of the tokens. */
export const token = {
  signal: () => themeRgb('--color-signal', [0, 0.25, 0.945]),
  star: () => themeRgb('--color-star', [1, 0.098, 0.267]),
};

/**
 * Two theme colours mixed in oklch, as the page would mix them, for a shader:
 * `t` is how far from `a` toward `b` (0 is all `a`). Names are token names
 * without the prefix, e.g. mixOklch('signal', 'star', 0.5).
 */
export function mixOklch(a: string, b: string, t: number): Rgb {
  const pct = Math.round((1 - t) * 1000) / 10;
  return cssRgb(`color-mix(in oklch, var(--color-${a}) ${pct}%, var(--color-${b}))`, token.signal());
}

/** '#rrggbb', the colour format Paper parses. */
export function toHex(rgb: Rgb): string {
  return '#' + rgb.map((c) => Math.round(Math.min(1, Math.max(0, c)) * 255).toString(16).padStart(2, '0')).join('');
}
