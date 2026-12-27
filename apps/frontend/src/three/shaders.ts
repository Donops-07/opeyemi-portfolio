import * as THREE from "three";

/**
 * Custom GLSL Atmospheric Gradient & Subtle Volumetric Glow Sky Dome.
 * Replaces flat solid background clearColors with cinematic studio depth.
 */
export function createAtmosphereDomeMaterial(
  topColorHex: number,
  horizonColorHex: number,
  glowColorHex: number
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uTopColor: { value: new THREE.Color(topColorHex) },
      uHorizonColor: { value: new THREE.Color(horizonColorHex) },
      uGlowColor: { value: new THREE.Color(glowColorHex) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uGlowColor;
      varying vec3 vWorldDir;

      void main() {
        float h = clamp(vWorldDir.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 baseGrad = mix(uHorizonColor, uTopColor, smoothstep(0.18, 0.88, h));

        // Soft animated studio light bloom in upper-right / horizon quadrant
        vec3 glowDir = normalize(vec3(0.45 + sin(uTime * 0.18) * 0.15, 0.22, -0.82));
        float glowFactor = pow(max(dot(normalize(vWorldDir), glowDir), 0.0), 4.0);
        vec3 col = baseGrad + uGlowColor * glowFactor * 0.42;

        // Subtle counter-horizon aura
        float horizonBand = exp(-abs(vWorldDir.y + 0.06) * 5.2);
        col += uGlowColor * horizonBand * 0.12;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Custom GLSL Radial-Fading Architectural Floor Plane.
 * Eliminates harsh GridHelper lines with smooth anti-aliased radial fade & subtle kinetic ripples.
 */
export function createRadialFloorMaterial(
  lineColorHex: number,
  baseColorHex: number,
  opacity = 0.45,
  gridScale = 1.4
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uLineColor: { value: new THREE.Color(lineColorHex) },
      uBaseColor: { value: new THREE.Color(baseColorHex) },
      uOpacity: { value: opacity },
      uScale: { value: gridScale },
    },
    vertexShader: /* glsl */ `
      varying vec2 vWorldXZ;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldXZ = worldPos.xz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uLineColor;
      uniform vec3 uBaseColor;
      uniform float uOpacity;
      uniform float uScale;
      varying vec2 vWorldXZ;

      void main() {
        vec2 coord = vWorldXZ * uScale;
        vec2 grid = abs(fract(coord - 0.5) - 0.5) / max(fwidth(coord), vec2(0.0001));
        float line = 1.0 - min(min(grid.x, grid.y), 1.0);

        float dist = length(vWorldXZ);
        float radialFade = 1.0 - smoothstep(4.5, 22.0, dist);
        float pulseRing = smoothstep(0.18, 0.0, abs(fract(dist * 0.11 - uTime * 0.08) - 0.5)) * 0.35;

        float alpha = (line * 0.65 + pulseRing * line + 0.08) * radialFade * uOpacity;
        vec3 col = mix(uBaseColor, uLineColor, clamp(line + pulseRing, 0.0, 1.0));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Custom GLSL Fresnel Iridescent Energy Core Shader for the 3D PA & focal beacons.
 */
export function createFresnelCoreMaterial(
  primaryHex: number,
  secondaryHex: number
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPulse: { value: 0 },
      uPrimary: { value: new THREE.Color(primaryHex) },
      uSecondary: { value: new THREE.Color(secondaryHex) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uPulse;
      uniform vec3 uPrimary;
      uniform vec3 uSecondary;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vLocalPos;

      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.2);
        float swirl = 0.5 + 0.5 * sin(vLocalPos.y * 8.0 - uTime * 3.2 + vLocalPos.x * 5.0);
        vec3 col = mix(uPrimary, uSecondary, clamp(fresnel * 0.75 + swirl * 0.35, 0.0, 1.0));
        col *= (1.1 + fresnel * 0.95 + uPulse * 0.7);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}
