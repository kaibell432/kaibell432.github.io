import { useEffect, useRef, useState } from 'react';
import { themeRgb } from '../../themeColors';

/**
 * Shared plumbing for the Paper shader surfaces (hero sun, portrait, contact
 * plate). The page's WebGL budget is four contexts: the globe plus these three.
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
  ember: () => themeRgb('--color-ember', [0.965, 0.278, 0.149]),
  chassis: () => themeRgb('--color-chassis', [0.075, 0.07, 0.055]),
  bone: () => themeRgb('--color-bone', [0.796, 0.792, 0.773]),
};

/** `a` mixed toward `b` by `t` (0 to 1), in sRGB. */
export function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** '#rrggbb', the colour format Paper parses. */
export function toHex(rgb: Rgb): string {
  return '#' + rgb.map((c) => Math.round(Math.min(1, Math.max(0, c)) * 255).toString(16).padStart(2, '0')).join('');
}
