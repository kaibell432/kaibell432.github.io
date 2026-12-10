import { useEffect, useRef, useState } from 'react';
import { themeRgb } from '../../themeColors';

/**
 * Shared plumbing for Contact's StaticRadialGradient Paper shader surface and
 * hardware GPU tier gating (used by Contact and the globe).
 */

export type GpuTier = 'off' | 'low' | 'high';

const SOFTWARE_RENDERER_RE =
  /swiftshader|llvmpipe|softpipe|software|basic render|vmware|virtualbox|mesa offscreen|apple software/i;

let cachedWebgl2Tier: GpuTier | undefined;
let cachedWebgl1Tier: GpuTier | undefined;

function probeTier(kind: 'webgl2' | 'webgl'): GpuTier {
  if (typeof window === 'undefined' || typeof document === 'undefined') return 'off';
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  if (nav.connection?.saveData) return 'off';

  let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
  try {
    gl = document.createElement('canvas').getContext(kind, {
      failIfMajorPerformanceCaveat: true,
      powerPreference: 'default',
    }) as WebGLRenderingContext | WebGL2RenderingContext | null;
    if (!gl) return 'off';

    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      const renderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? '');
      if (SOFTWARE_RENDERER_RE.test(renderer)) return 'off';
    }
  } catch {
    return 'off';
  } finally {
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  }

  const cores = nav.hardwareConcurrency ?? 8;
  const mem = nav.deviceMemory ?? 8;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  if (cores <= 4 || mem <= 4 || coarse) return 'low';
  return 'high';
}

/**
 * Hardware tier for WebGL2 shaders (Paper requires WebGL2). Returns 'off' when
 * WebGL2 is missing, slow/software-emulated (`failIfMajorPerformanceCaveat` or
 * SwiftShader/llvmpipe), or Data Saver is enabled.
 */
export function getGpuTier(): GpuTier {
  if (cachedWebgl2Tier === undefined) cachedWebgl2Tier = probeTier('webgl2');
  return cachedWebgl2Tier;
}

/**
 * Hardware tier for the WebGL1/2 globe (`cobe`), falling back to CSS/SVG `FixChart`
 * when no hardware GPU is available.
 */
export function getGlobeGpuTier(): GpuTier {
  if (cachedWebgl1Tier === undefined) {
    const t2 = getGpuTier();
    cachedWebgl1Tier = t2 !== 'off' ? t2 : probeTier('webgl');
  }
  return cachedWebgl1Tier;
}

/**
 * Whether hardware-accelerated WebGL2 is available.
 */
export function webglAvailable(): boolean {
  return getGpuTier() !== 'off';
}

/** 'idle': not on screen yet. 'live': mount the shader. 'off': no WebGL (or the context was lost): show the CSS fallback. */
export type ShaderState = 'idle' | 'live' | 'off';

/**
 * Decides when a surface should mount its shader: never without hardware WebGL2, and not until
 * the element is within `rootMargin` of the viewport, so the contexts, the image
 * fetch and the first draw wait until the surface is about to be seen. If the browser
 * later reclaims the context, the state drops to 'off' and the fallback takes over.
 */
export function useShaderGate<T extends HTMLElement>(rootMargin = '320px') {
  const ref = useRef<T>(null);
  const tier = getGpuTier();
  const [state, setState] = useState<ShaderState>(() => (tier !== 'off' ? 'idle' : 'off'));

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

  return [ref, state, tier] as const;
}

export type Rgb = [number, number, number];

/** A theme colour as sRGB (see themeColors.ts); the fallbacks are the sRGB renderings of the tokens. */
export const token = {
  signal: () => themeRgb('--color-signal', [0, 0.25, 0.945]),
  signalHi: () => themeRgb('--color-signal-hi', [0.16, 0.24, 1]),
  star: () => themeRgb('--color-star', [1, 0.098, 0.267]),
  /** The steps between blue and red (index.css :root): shaders blend neighbours, so they get the same stops as the CSS. */
  signalDeep: () => themeRgb('--signal-deep', [0.02, 0.1, 0.42]),
  dark: () => themeRgb('--dark-step', [0.08, 0.08, 0.08]),
  starDeep: () => themeRgb('--star-deep', [0.45, 0.04, 0.1]),
};


/** '#rrggbb', the colour format Paper parses. */
export function toHex(rgb: Rgb): string {
  return '#' + rgb.map((c) => Math.round(Math.min(1, Math.max(0, c)) * 255).toString(16).padStart(2, '0')).join('');
}
