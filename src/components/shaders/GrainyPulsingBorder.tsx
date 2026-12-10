import { ShaderMount, type ShaderMountProps } from '@paper-design/shaders-react';
import {
  defaultObjectSizing,
  getShaderColorFromString,
  getShaderNoiseTexture,
  pulsingBorderFragmentShader,
  PulsingBorderAspectRatios,
  ShaderFitOptions,
  type PulsingBorderAspectRatio,
} from '@paper-design/shaders';

/*
 * Paper's PulsingBorder shader with a grain overlay added at the end. PulsingBorder
 * has no grain setting of its own, and a separate grain shader would cost another
 * WebGL context, so the grain is written into the same shader: the maths of Paper's
 * own `grainOverlay` (two blended layers of value noise, pushed toward white or
 * black), plus a breakup of the light's opacity so the glow itself looks grained.
 *
 * The output is premultiplied, and the grain is scaled by the light's own opacity,
 * so it only shows where the aurora is: the transparent box around it stays clear.
 * The grain is fixed to screen pixels (gl_FragCoord) and does not move.
 */
const ANCHOR = 'fragColor = vec4(color, opacity);';
const GRAIN = `
  vec2 grainUV = gl_FragCoord.xy * .9;
  float grain = valueNoise(grainUV + vec2(3.));
  grain = mix(grain, valueNoise(mat2(.54, .84, -.84, .54) * grainUV - vec2(1.)), .5);
  grain = pow(grain, 1.3);
  float grainV = grain * 2. - 1.;

  float breakup = clamp(1. + u_grain * 1.1 * grainV, 0., 1.6);
  color *= breakup;
  opacity = clamp(opacity * breakup, 0., 1.);

  float grainStrength = pow(u_grain * abs(grainV), .8);
  color = mix(color, vec3(step(0., grainV)) * opacity, min(1., .35 * grainStrength));
  color = min(color, vec3(opacity));

  ${ANCHOR}`;

if (pulsingBorderFragmentShader.split(ANCHOR).length !== 2) {
  console.warn('GrainyPulsingBorder: the PulsingBorder shader changed shape; drawing it without grain.');
}

const fragmentShader = pulsingBorderFragmentShader
  .replace('uniform float u_smokeSize;', 'uniform float u_smokeSize;\nuniform float u_grain;')
  .replace(ANCHOR, GRAIN);

type Props = Omit<ShaderMountProps, 'fragmentShader' | 'uniforms'> & {
  colors: string[];
  colorBack: string;
  scale: number;
  roundness: number;
  aspectRatio: PulsingBorderAspectRatio;
  thickness: number;
  softness: number;
  intensity: number;
  bloom: number;
  spots: number;
  spotSize: number;
  pulse: number;
  smoke: number;
  smokeSize: number;
  /** Strength of the grain, 0 to 1. */
  grain: number;
};

export default function GrainyPulsingBorder({
  colors,
  colorBack,
  scale,
  roundness,
  aspectRatio,
  thickness,
  softness,
  intensity,
  bloom,
  spots,
  spotSize,
  pulse,
  smoke,
  smokeSize,
  grain,
  ...props
}: Props) {
  const uniforms = {
    u_colorBack: getShaderColorFromString(colorBack),
    u_colors: colors.map(getShaderColorFromString),
    u_colorsCount: colors.length,
    u_roundness: roundness,
    u_thickness: thickness,
    u_marginLeft: 0,
    u_marginRight: 0,
    u_marginTop: 0,
    u_marginBottom: 0,
    u_aspectRatio: PulsingBorderAspectRatios[aspectRatio],
    u_softness: softness,
    u_intensity: intensity,
    u_bloom: bloom,
    u_spots: spots,
    u_spotSize: spotSize,
    u_pulse: pulse,
    u_smoke: smoke,
    u_smokeSize: smokeSize,
    u_grain: grain,
    u_noiseTexture: getShaderNoiseTexture(),
    u_fit: ShaderFitOptions[defaultObjectSizing.fit],
    u_rotation: defaultObjectSizing.rotation,
    u_scale: scale,
    u_offsetX: defaultObjectSizing.offsetX,
    u_offsetY: defaultObjectSizing.offsetY,
    u_originX: defaultObjectSizing.originX,
    u_originY: defaultObjectSizing.originY,
    u_worldWidth: defaultObjectSizing.worldWidth,
    u_worldHeight: defaultObjectSizing.worldHeight,
  };
  return <ShaderMount {...props} fragmentShader={fragmentShader} uniforms={uniforms} />;
}
