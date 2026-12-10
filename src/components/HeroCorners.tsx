import { useMemo, type CSSProperties } from 'react';

const CSS_TILE_SIZE = 160;
const cachedGrainTiles = new Map<number, string | null>();

function getDevicePixelRatio(): number {
  if (typeof window === 'undefined') return 1;
  return Math.min(Math.max(Math.round(window.devicePixelRatio || 1), 1), 2);
}

/**
 * Generates a DPR-matched monochrome film-grain PNG tile centered at mid-gray
 * (128) once per DPR per session so each texel maps 1:1 to a physical pixel.
 * Returns null if 2D canvas is unavailable (e.g. SSR or restricted environments).
 */
function getGrainTile(dpr: number): string | null {
  if (cachedGrainTiles.has(dpr)) return cachedGrainTiles.get(dpr) ?? null;
  if (typeof document === 'undefined') return null;

  try {
    const px = CSS_TILE_SIZE * dpr;
    const canvas = document.createElement('canvas');
    canvas.width = px;
    canvas.height = px;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      cachedGrainTiles.set(dpr, null);
      return null;
    }

    const image = ctx.createImageData(px, px);
    const { data } = image;
    let seed = 0x9e3779b9;

    for (let i = 0; i < data.length; i += 4) {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      const unit = (seed >>> 0) / 0xffffffff;
      const shaped = Math.sign(unit - 0.5) * Math.pow(Math.abs(unit - 0.5) * 2, 0.75);
      const v = Math.round(128 + shaped * 105);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }

    ctx.putImageData(image, 0, 0);
    const dataUrl = canvas.toDataURL('image/png');
    cachedGrainTiles.set(dpr, dataUrl);
    return dataUrl;
  } catch {
    cachedGrainTiles.set(dpr, null);
    return null;
  }
}

const TOP_LEFT_GLOW: CSSProperties = {
  backgroundImage: [
    'radial-gradient(44% 46% at 0% 0% in oklch, color-mix(in oklch, var(--color-star) 95%, transparent) 0%, color-mix(in oklch, var(--color-star) 78%, transparent) 28%, color-mix(in oklch, var(--star-deep) 68%, transparent) 48%, color-mix(in oklch, var(--dark-step) 55%, transparent) 64%, transparent 88%)',
    'radial-gradient(66% 64% at 10% 10% in oklch, color-mix(in oklch, var(--color-signal) 80%, transparent) 0%, color-mix(in oklch, var(--color-signal) 44%, transparent) 44%, transparent 94%)',
  ].join(', '),
};

const BOTTOM_RIGHT_GLOW: CSSProperties = {
  backgroundImage: [
    'radial-gradient(48% 42% at 100% 100% in oklch, color-mix(in oklch, var(--color-star) 95%, transparent) 0%, color-mix(in oklch, var(--color-star) 78%, transparent) 28%, color-mix(in oklch, var(--star-deep) 68%, transparent) 48%, color-mix(in oklch, var(--dark-step) 55%, transparent) 64%, transparent 88%)',
    'radial-gradient(66% 64% at 90% 90% in oklch, color-mix(in oklch, var(--color-signal) 80%, transparent) 0%, color-mix(in oklch, var(--color-signal) 44%, transparent) 44%, transparent 94%)',
  ].join(', '),
};

const TOP_LEFT_MASK = 'radial-gradient(70% 68% at 10% 10%, oklch(0% 0 0) 0%, oklch(0% 0 0) 32%, transparent 92%)';
const BOTTOM_RIGHT_MASK = 'radial-gradient(70% 68% at 90% 90%, oklch(0% 0 0) 0%, oklch(0% 0 0) 32%, transparent 92%)';

const TILE_BACKGROUND_SIZE = `${CSS_TILE_SIZE}px ${CSS_TILE_SIZE}px`;

function buildGrainStyle(grainTile: string | null, mask: string): CSSProperties | undefined {
  if (!grainTile) return undefined;
  return {
    backgroundImage: `url(${grainTile})`,
    backgroundRepeat: 'repeat',
    backgroundSize: TILE_BACKGROUND_SIZE,
    imageRendering: 'pixelated',
    mixBlendMode: 'overlay',
    opacity: 0.55,
    maskImage: mask,
    WebkitMaskImage: mask,
  };
}

/**
 * Ambient light in the hero's corners: two CSS-composited corner layers with
 * wide-gamut OKLCH radial glows and a masked DPR-matched procedural film-grain overlay.
 * Keeps the middle clear so the globe stands on plain charcoal, while the outer
 * corner tips warm from signal into star.
 */
export function HeroCorners() {
  const grainTile = useMemo(() => getGrainTile(getDevicePixelRatio()), []);

  const topLeftGrainStyle = useMemo(() => buildGrainStyle(grainTile, TOP_LEFT_MASK), [grainTile]);
  const bottomRightGrainStyle = useMemo(() => buildGrainStyle(grainTile, BOTTOM_RIGHT_MASK), [grainTile]);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="hero-corner pointer-events-none absolute top-0 left-0 h-[64%] min-h-[300px] w-[58%] min-w-[300px] origin-top-left"
        style={TOP_LEFT_GLOW}
      >
        {topLeftGrainStyle ? <div className="pointer-events-none absolute inset-0" style={topLeftGrainStyle} /> : null}
      </div>
      <div
        className="hero-corner hero-corner-b pointer-events-none absolute right-0 bottom-0 h-[62%] min-h-[300px] w-[60%] min-w-[300px] origin-bottom-right"
        style={BOTTOM_RIGHT_GLOW}
      >
        {bottomRightGrainStyle ? (
          <div className="pointer-events-none absolute inset-0" style={bottomRightGrainStyle} />
        ) : null}
      </div>
    </div>
  );
}
