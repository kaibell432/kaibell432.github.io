import { lazy } from 'react';

/**
 * The Paper shader components, loaded on demand. They only mount once a surface is
 * near the viewport (see useShaderGate), so the shader library stays out of the
 * first load in its own chunk. Render them inside <Suspense fallback={null}>: the
 * CSS layer under each surface shows until the chunk arrives.
 */
export const StaticRadialGradient = lazy(() =>
  import('@paper-design/shaders-react').then((m) => ({ default: m.StaticRadialGradient })),
);
export const PulsingBorder = lazy(() =>
  import('@paper-design/shaders-react').then((m) => ({ default: m.PulsingBorder })),
);
