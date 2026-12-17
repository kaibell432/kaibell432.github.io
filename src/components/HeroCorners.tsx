import { useMemo, type CSSProperties } from 'react';

const CSS_TILE_SIZE = 140;
const cachedGrainTiles = new Map<number, string | null>();

function getDevicePixelRatio(): number {
  if (typeof window === 'undefined') return 1;
  return Math.min(Math.max(Math.round(window.devicePixelRatio || 1), 1), 2);
}

/**
 * Generates a subtle DPR-matched monochrome film-grain tile once per DPR to
 * give the atmospheric horizon wash crisp print texture and prevent banding.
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
      const v = Math.round(128 + (unit - 0.5) * 160);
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

/**
 * Luminous atmospheric horizon cast upward from `.signal-band`, aligned to its
 * ultramarine (30%–80%) and scarlet (95%) segments so the lower light bar reads
 * like a physical backlit optical slit on matte charcoal.
 */
const HORIZON_WASH: CSSProperties = {
  backgroundImage: [
    'radial-gradient(30% 82% at 95% 100% in oklch, color-mix(in oklch, var(--color-star) 72%, transparent) 0%, color-mix(in oklch, var(--star-deep) 40%, transparent) 34%, color-mix(in oklch, var(--star-deep) 12%, transparent) 62%, transparent 84%)',
    'radial-gradient(76% 96% at 54% 100% in oklch, color-mix(in oklch, var(--color-signal) 68%, transparent) 0%, color-mix(in oklch, var(--signal-deep) 44%, transparent) 32%, color-mix(in oklch, var(--signal-deep) 16%, transparent) 62%, transparent 100%)',
  ].join(', '),
  maskImage: 'linear-gradient(to top, #000 0%, rgb(0 0 0 / 0.8) 28%, rgb(0 0 0 / 0.28) 62%, transparent 100%)',
  WebkitMaskImage: 'linear-gradient(to top, #000 0%, rgb(0 0 0 / 0.8) 28%, rgb(0 0 0 / 0.28) 62%, transparent 100%)',
};

const HORIZON_EDGE_BLOOM: CSSProperties = {
  maskImage: 'linear-gradient(to top, #000 0%, rgb(0 0 0 / 0.48) 38%, transparent 100%)',
  WebkitMaskImage: 'linear-gradient(to top, #000 0%, rgb(0 0 0 / 0.48) 38%, transparent 100%)',
};

/**
 * Atmospheric horizon rising directly out of `.signal-band`.
 * Pure CSS + tiny cached grain tile: zero WebGL contexts and zero per-frame cost.
 */
export function HeroCorners() {
  const grainTile = useMemo(() => getGrainTile(getDevicePixelRatio()), []);

  const grainStyle = useMemo<CSSProperties | undefined>(() => {
    if (!grainTile) return undefined;
    return {
      backgroundImage: `url(${grainTile})`,
      backgroundRepeat: 'repeat',
      backgroundSize: `${CSS_TILE_SIZE}px ${CSS_TILE_SIZE}px`,
      imageRendering: 'pixelated',
      mixBlendMode: 'overlay',
      opacity: 0.24,
      maskImage: 'linear-gradient(to top, #000 0%, rgb(0 0 0 / 0.58) 38%, transparent 90%)',
      WebkitMaskImage: 'linear-gradient(to top, #000 0%, rgb(0 0 0 / 0.58) 38%, transparent 90%)',
    };
  }, [grainTile]);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Dusk horizon plume aligned to .signal-band's blue and red segments. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%] min-h-[240px] max-h-[470px]" style={HORIZON_WASH} />
      {/* Backlit optical slit bloom directly above .signal-band. */}
      <div
        className="signal-band pointer-events-none absolute inset-x-0 bottom-0 h-16 opacity-65 blur-[18px]"
        style={HORIZON_EDGE_BLOOM}
      />
      {/* Fine film grain confined to the horizon wash. */}
      {grainStyle ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%] min-h-[240px] max-h-[470px]" style={grainStyle} />
      ) : null}
    </div>
  );
}
