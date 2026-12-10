import { lazy } from 'react';

/**
 * The Paper shader component, loaded on demand. It only mounts once the contact
 * plate is near the viewport (see useShaderGate), so the shader library stays out
 * of the first load in its own chunk. Render inside <Suspense fallback={null}>:
 * the CSS layer under the surface shows until the chunk arrives.
 */
export const StaticRadialGradient = lazy(() =>
  import('@paper-design/shaders-react').then((m) => ({ default: m.StaticRadialGradient })),
);
