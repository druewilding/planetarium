// Shared GLSL snippets.

import { SAMPLES as SKYLINE_SAMPLES } from "../terrain.js";

/** Display pipeline: luminance (cd/m²) → exposure → filmic tone map → sRGB. */
export const DISPLAY = /* glsl */ `
uniform float uExposure;
uniform float uScotopic;

float acesCurve(float x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

// Hue-preserving filmic curve: compress luminance, keep colour, and only roll
// into white once a channel overflows. Twilight glows stay orange instead of
// clipping to white.
vec3 acesFilm(vec3 x) {
  float y = dot(x, vec3(0.2126, 0.7152, 0.0722));
  if (y <= 0.0) return vec3(0.0);
  vec3 o = x * (acesCurve(y) / y);
  float m = max(o.r, max(o.g, o.b));
  if (m > 1.0) {
    float t = min(1.0, (m - 1.0) / 2.0);
    o = o / m * (1.0 - t) + t;
  }
  return clamp(o, 0.0, 1.0);
}

vec3 linearToSrgb(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Night vision: colours wash out and shift blue when the eye is dark-adapted
// (by \`amount\`: uScotopic, for most things).
vec3 scotopic(vec3 c, float amount) {
  float y = dot(c, vec3(0.2126, 0.7152, 0.0722));
  return mix(c, y * vec3(0.82, 0.92, 1.18), amount);
}
vec3 scotopic(vec3 c) {
  return scotopic(c, uScotopic);
}

// \`night\`: how much the dark-adapted eye washes out the colour here (bright lights
// in the dark, like a city's, keep theirs).
vec4 display(vec3 luminance, float night) {
  vec3 c = acesFilm(scotopic(luminance, night) * uExposure);
  c = linearToSrgb(c);
  c += (hash12(gl_FragCoord.xy) - 0.5) / 255.0; // dither away banding
  return vec4(c, 1.0);
}
vec4 display(vec3 luminance) {
  return display(luminance, uScotopic);
}
`;

/**
 * The line of sight through a pixel of a shell round you (the Earth's globe, Saturn's
 * rings), worked out from where the pixel is on screen: its vertex shader sets vClip to
 * gl_Position.xyw.
 */
export const LINE_OF_SIGHT = /* glsl */ `
uniform float uStereo;
uniform float uProjScale;
uniform float uAspect;
varying vec3 vClip;

// The line of sight through this pixel, worked out from where the pixel is
// on screen (the projection, undone as in projection.js unproject). Blending
// it from the shell's corners instead is slightly off inside each triangle
// once the view curves (stereographic), and the Earth shows the facets.
vec3 lineOfSight() {
  vec2 ndc = vClip.xy / vClip.z;
  vec2 p = vec2(ndc.x * uAspect, ndc.y);
  float rho = length(p);
  float r = rho / uProjScale;
  float theta;
  if (uStereo <= 0.0) theta = atan(r);
  else {
    float lo = 0.0;
    float hi = mix(1.5, 2.6, uStereo);
    for (int i = 0; i < 24; i++) {
      float mid = 0.5 * (lo + hi);
      if (mix(tan(min(mid, 1.55)), 2.0 * tan(0.5 * mid), uStereo) < r) lo = mid;
      else hi = mid;
    }
    theta = 0.5 * (lo + hi);
  }
  vec3 v = rho < 1e-9 ? vec3(0.0, 0.0, -1.0) : vec3(p / rho * sin(theta), -cos(theta));
  return normalize(v * mat3(viewMatrix)); // (view → world: the rotation's transpose)
}
`;

/** Sky texture lookup. The sky texture is equirectangular in azimuth, with
 *  altitude packed as sign(alt)·sqrt(|alt|/90°) so the horizon gets detail. */
export const SKY_LOOKUP = /* glsl */ `
uniform sampler2D uSky;
uniform float uSkyUnstore; // the texture holds the sky times its atmosphere's \`store\`

vec2 skyUv(vec3 d) {
  float az = atan(d.x, -d.z);
  float u = fract(az / 6.28318530718);
  float alt = asin(clamp(d.y, -1.0, 1.0));
  float t = sign(alt) * sqrt(abs(alt) / 1.57079632679);
  return vec2(u, 0.5 + 0.5 * t);
}

vec3 skyAt(vec3 d) {
  return texture2D(uSky, skyUv(d)).rgb * uSkyUnstore;
}
`;

/** Atmospheric refraction, applied to directions near the horizon. */
export const REFRACTION = /* glsl */ `
uniform float uRefract; // (0…1: how much of the air is above you, or 0 with it off)

vec3 refractDir(vec3 d) {
  if (uRefract <= 0.0) return d;
  float alt = asin(clamp(d.y, -1.0, 1.0));
  float altDeg = degrees(alt);
  if (altDeg < -89.0) return d;
  float hd = max(altDeg, -1.0);
  float r = 1.02 / tan(radians(hd + 10.3 / (hd + 5.11))) / 60.0;
  if (altDeg < -1.0) r *= (altDeg + 90.0) / 89.0;
  float alt2 = alt + radians(r) * uRefract;
  float h = length(d.xz);
  if (h < 1e-6) return d;
  return vec3(d.x / h * cos(alt2), sin(alt2), d.z / h * cos(alt2));
}
`;

/** Projection (see src/projection.js): perspective when zoomed in, blending into
 *  stereographic for wide views. Depth comes from distance, so the usual
 *  layering (ground in front of stars, Moon in front of Sun) still works. */
export const PROJECTION = /* glsl */ `
uniform float uStereo;
uniform float uProjScale;
uniform float uAspect;

vec4 projectView(vec4 viewPos) {
  if (uStereo <= 0.0) return projectionMatrix * viewPos;
  vec3 p = viewPos.xyz;
  float dist = length(p);
  vec3 d = p / dist;
  float sinT = length(d.xy);
  float theta = atan(sinT, -d.z);
  float rp = tan(min(theta, 1.55));
  float rs = 2.0 * tan(theta * 0.5);
  float r = mix(rp, rs, uStereo);
  vec2 xy = sinT > 1e-6 ? d.xy / sinT * r * uProjScale : vec2(0.0);
  xy.x /= uAspect;
  // Anything too far behind is pushed past the far plane and clipped.
  float limit = mix(1.5, 2.6, uStereo);
  float z = theta > limit ? 2.0 : (dist - 1000.0) / 1100.0;
  return vec4(xy, z, 1.0);
}
`;

/**
 * The land: the skyline (see terrain.js, one altitude per half degree of azimuth)
 * and whether the ground is see-through. With solid ground off you peer through the
 * earth: below the land the sky is dark, and stars shine as if above the air.
 */
export const LAND = /* glsl */ `
uniform sampler2D uHorizon;
uniform float uTerrain;
uniform float uSunk;
uniform float uSeeThrough;

// Skyline altitude (radians) towards a direction; 0 for a flat horizon.
float landAlt(vec3 d) {
  float az = atan(d.x, -d.z);
  float s = texture2D(uHorizon, vec2(fract(az / 6.28318530718 + 0.5 / ${SKYLINE_SAMPLES}.0), 0.5)).r;
  return radians(s) * step(0.001, max(uTerrain, uSunk));
}

// 1 when looking through see-through ground (below the land), else 0.
float throughEarth(vec3 d) {
  if (uSeeThrough < 0.5) return 0.0;
  float top = max(landAlt(d), 0.0);
  return 1.0 - smoothstep(top - 0.002, top + 0.002, asin(clamp(d.y, -1.0, 1.0)));
}

// The natural night-sky glow (cd/m²): the sky "through the earth" is always this dark.
const vec3 THROUGH_EARTH_SKY = vec3(2.1e-4, 2.5e-4, 3.2e-4);
`;

/**
 * Seeing through the air, as the eye does: how many times as much air the light comes
 * through as from straight up (Kasten–Young), and the faintest star you can see against
 * sky of luminance L, cd/m² (Schaefer). The same sums as airmass() and limitingMag() in
 * deepsky.js, which the labels and the info panel use.
 */
export const SEEING = /* glsl */ `
float airmass(float altDeg) {
  float h = max(altDeg, -1.5);
  return 1.0 / (sin(radians(h)) + 0.50572 * pow(h + 6.07995, -1.6364));
}
float limitingMag(float L) {
  return 7.93 - 5.0 * log(1.0 + 63.0 * sqrt(L)) / log(10.0);
}
`;
