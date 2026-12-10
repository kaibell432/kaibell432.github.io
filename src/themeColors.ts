/**
 * Theme colours for code that cannot read CSS colours itself (cobe, the Paper
 * shaders). The tokens in world.css are OKLCH, which those libraries cannot
 * parse, so the browser does the conversion: paint one pixel of the colour on a
 * 2D canvas and read the sRGB bytes back. WebGL here draws in sRGB, so
 * wide-gamut (P3) values clamp to the nearest sRGB colour.
 */
let probe: CanvasRenderingContext2D | null | undefined;

/** A theme colour (a CSS custom property name, e.g. '--color-signal') as a 0–1 sRGB triple. */
export function themeRgb(name: string, fallback: [number, number, number]): [number, number, number] {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  if (probe === undefined) probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!value || !probe) return fallback;
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = 'transparent';
  probe.fillStyle = value;
  if (probe.fillStyle === 'rgba(0, 0, 0, 0)') return fallback; // not a colour the browser understands
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  return [r! / 255, g! / 255, b! / 255];
}

/** A theme colour as a '#rrggbb' string, for libraries that take hex. */
export function themeHex(name: string, fallback: string): string {
  const fb = /^#([0-9a-f]{6})$/i.exec(fallback);
  const n = fb ? parseInt(fb[1]!, 16) : 0;
  const [r, g, b] = themeRgb(name, [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]);
  return '#' + [r, g, b].map((c) => Math.round(c * 255).toString(16).padStart(2, '0')).join('');
}
