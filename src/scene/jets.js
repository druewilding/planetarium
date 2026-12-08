// Enceladus's jets, standing on it, up above it, or flying in to it: a glow over its south
// pole, brightest looking towards the Sun. (See plume.js for what's there, and how it's
// lit: the same sums, in GLSL.)
//
// Like the globes (see earth.js) and Saturn's rings (rings.js), they're a shell round you,
// and each pixel adds up the sunlit ice along its line of sight, out to where it meets the
// ground. Most of it is low down, near the stripes, so the steps along the way are packed
// closest round where the line of sight comes nearest the ground. Where Enceladus's own
// shadow falls, they're dark: from the ground at night, you can see them lit high above,
// as noctilucent clouds are at home.

import * as THREE from "three";

import { ENCELADUS_RADIUS_KM } from "../constants.js";
import { PLUME, TIGER_STRIPES } from "../plume.js";

// In front of a moon's globe (910: see shellOrder in earth.js), so they show over it from
// above, but behind the ground (900), which hides them below the horizon.
const SHELL = 905;
// Drawn after the Sun (6) and the planets and moons, as the rings are: light added on top.
const ORDER = 6.6;
const JET_STEPS = 96; // (through the jets)
const STEPS = 48; // (through the broad plume, each side of where the line of sight comes nearest the ground)

const f = (x) => x.toFixed(6);

/** The jets, over Enceladus's south pole. */
export function createJets(shared, glsl) {
  const uniforms = {
    ...shared,
    uEarthDir: { value: new THREE.Vector3(0, -1, 0) }, // from you to its centre
    uHeight: { value: 0 }, // how far out you are, less 1, in its radii
    uToEarth: { value: new THREE.Matrix3() }, // world frame → its own axes
    uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uSunE: { value: 0 },
    uLit: { value: 1 }, // how much sunlight gets past Saturn and its rings (see moonsOf)
    uStrength: { value: 1 }, // see plumeStrength
    uLocal: { value: 1 },
    uAlpha: { value: 1 },
  };
  const R = ENCELADUS_RADIUS_KM;
  const stripes = TIGER_STRIPES.map(
    (s, i) => `jets += curtain(foot, h, vec2(${f(s.centre[0])}, ${f(s.centre[1])}), ${f(s.halfKm)}, w, blur, ${i}.0);`
  ).join("\n          ");
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      ${glsl.PROJECTION}
      varying vec3 vClip;
      void main() {
        gl_Position = projectView(modelViewMatrix * vec4(position, 1.0));
        vClip = gl_Position.xyw;
      }
    `,
    fragmentShader: /* glsl */ `
      ${glsl.DISPLAY}
      ${glsl.LINE_OF_SIGHT}
      uniform vec3 uEarthDir;
      uniform float uHeight;
      uniform mat3 uToEarth;
      uniform vec3 uSunDir;
      uniform float uSunE;
      uniform float uLit;
      uniform float uStrength;
      uniform float uLocal;
      uniform float uAlpha;
      const float PI = 3.14159265359;
      const float R = ${R.toFixed(1)};
      const float TOP = ${f(1 + PLUME.topKm / R)};
      const float JETS_TOP = ${f(1 + PLUME.jetsTopKm / R)};
      const float JETS_REACH = ${f(PLUME.jetsReachKm / R)};
      const vec2 ALONG = vec2(${f(TIGER_STRIPES[0].along[0])}, ${f(TIGER_STRIPES[0].along[1])});

      // One stripe's curtain of jets, at \`foot\` (seen from below the pole, in its radii), \`h\`
      // km up: see plumeDensity and fromStripe in plume.js.
      float curtain(vec2 foot, float h, vec2 centre, float halfKm, float w, float blur, float i) {
        vec2 dv = (foot - centre) * R;
        float a = dot(dv, ALONG);
        float across = dv.y * ALONG.x - dv.x * ALONG.y;
        float past = max(0.0, abs(a) - halfKm);
        float k = ${f((2 * Math.PI) / PLUME.jetSpacingKm)};
        float lean = ${f(PLUME.lean)} * sin(k * a / 3.0 + 2.3 * i) * h;
        float d = length(vec2(past, across - lean));
        float bead = pow(0.5 + 0.5 * cos(k * a + 1.7 * i), 6.0);
        return exp(-(d / w) * (d / w)) / w * (blur + (1.0 - blur) * (0.1 + ${f(0.9 / (924 / 4096))} * bead));
      }
      // See jetsDensity and broadDensity in plume.js.
      float jetsAt(vec3 p) {
        float r = length(p);
        float h = (r - 1.0) * R;
        if (h < 0.0 || h > ${f(PLUME.jetsTopKm)} || p.z >= 0.0 || length(p.xy) > JETS_REACH) return 0.0;
        vec2 foot = p.xy / r;
        float w = ${f(PLUME.footKm)} + ${f(PLUME.fan)} * h;
        float blur = min(1.0, w / ${f(4 * PLUME.jetSpacingKm)});
        float jets = 0.0;
        ${stripes}
        return ${f(PLUME.jets)} * jets * exp(-h / ${f(PLUME.jetHeightKm)});
      }
      float broadAt(vec3 p) {
        float r = length(p);
        float h = (r - 1.0) * R;
        if (h < 0.0 || r > TOP || p.z >= 0.0) return 0.0;
        float south = smoothstep(0.0, 0.5, -p.z / r);
        float W = ${f(PLUME.plumeKm)} + ${f(PLUME.plumeFan)} * h;
        float rho = length(p.xy / r) * R;
        float plume = exp(-(rho / W) * (rho / W)) / (W * W) * (1.0 - exp(-h / 40.0));
        return ${f(PLUME.plume)} * plume * south * exp(-h / ${f(PLUME.plumeHeightKm)});
      }
      // See phase in plume.js: 1 at 20°.
      float phase(float c) {
        float g = ${f(PLUME.g)};
        float hg = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * c, 1.5);
        float at20 = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * ${f(Math.cos((20 * Math.PI) / 180))}, 1.5);
        return hg / at20;
      }
      // Is the way to the Sun from p clear of the globe? (Its shadow's edge blurred over a few
      // km, more than the Sun's width does out here, so stepping through it doesn't show.)
      float sunlit(vec3 p, vec3 s) {
        float b = dot(p, s);
        if (b > 0.0) return 1.0;
        return smoothstep(1.0, 1.03, sqrt(max(0.0, dot(p, p) - b * b)));
      }

      void main() {
        vec3 d = lineOfSight();
        vec3 o = uToEarth * (-uEarthDir * (1.0 + uHeight)); // you, from its middle
        vec3 v = uToEarth * d;
        // Where the line of sight is within the plume's reach, up to the ground.
        float b = dot(o, v);
        float c = dot(o, o) - TOP * TOP;
        float disc = b * b - c;
        if (disc <= 0.0) discard;
        float t0 = max(0.0, -b - sqrt(disc));
        float t1 = -b + sqrt(disc);
        float cg = dot(o, o) - 1.0;
        float dg = b * b - cg;
        if (dg > 0.0 && -b - sqrt(dg) > 0.0) t1 = min(t1, -b - sqrt(dg));
        if (t1 <= t0) discard;
        vec3 s = normalize(uToEarth * uSunDir);
        // (Each pixel's steps a little further along than its neighbours', at random, so what
        // falls between them shows as a fine grain, not bands.)
        vec3 q3 = fract(vec3(gl_FragCoord.xyx) * 0.1031);
        q3 += dot(q3, q3.yzx + 33.33);
        float jitter = fract((q3.x + q3.y) * q3.z);
        float sum = 0.0;
        // The jets: in even steps, fine enough for them, through the little room they're in,
        // low over the pole (within JETS_TOP of its middle, and JETS_REACH of its axis).
        float jb = b;
        float jc = dot(o, o) - JETS_TOP * JETS_TOP;
        float jd = jb * jb - jc;
        if (jd > 0.0) {
          float a0 = max(t0, -jb - sqrt(jd));
          float a1 = min(t1, -jb + sqrt(jd));
          // (And within the cylinder round its axis.)
          float ca = dot(v.xy, v.xy);
          float cb = dot(o.xy, v.xy);
          float cc = dot(o.xy, o.xy) - JETS_REACH * JETS_REACH;
          float cd = cb * cb - ca * cc;
          if (ca > 1e-9 && cd > 0.0) {
            a0 = max(a0, (-cb - sqrt(cd)) / ca);
            a1 = min(a1, (-cb + sqrt(cd)) / ca);
          } else if (cc > 0.0) a1 = a0; // (parallel to the axis, and outside it)
          if (a1 > a0) {
            // (Standing among them, packed closest round you, where they're nearest and biggest:
            // squared steps out from you.)
            float k = a0 <= 0.0 ? 2.0 : 1.0;
            for (int i = 0; i < ${JET_STEPS}; i++) {
              float u0 = float(i) / ${JET_STEPS.toFixed(1)};
              float u1 = float(i + 1) / ${JET_STEPS.toFixed(1)};
              vec3 p = o + v * (a0 + (a1 - a0) * pow(mix(u0, u1, jitter), k));
              float rho = jetsAt(p);
              if (rho > 0.0) sum += rho * sunlit(p, s) * (a1 - a0) * (pow(u1, k) - pow(u0, k)) * R;
            }
          }
        }
        // The broad plume, smooth: packed closest where the line of sight comes nearest the
        // ground, in squared steps out each side.
        float tc = clamp(-b, t0, t1);
        for (int side = 0; side < 2; side++) {
          float span = side == 0 ? tc - t0 : t1 - tc;
          if (span <= 0.0) continue;
          float dir = side == 0 ? -1.0 : 1.0;
          for (int i = 0; i < ${STEPS}; i++) {
            float u0 = float(i) / ${STEPS.toFixed(1)};
            float u1 = float(i + 1) / ${STEPS.toFixed(1)};
            float u = mix(u0, u1, jitter);
            vec3 p = o + v * (tc + dir * span * u * u);
            float rho = broadAt(p);
            if (rho > 0.0) sum += rho * sunlit(p, s) * span * (u1 * u1 - u0 * u0) * R;
          }
        }
        // (Brightest looking towards the Sun: the light going on through it, scattered a little your way.)
        float iF = sum * phase(dot(s, v)) * uStrength * uLit;
        vec3 L = vec3(0.97, 0.98, 1.0) * iF * uSunE / PI;
        if (dot(L, L) < 1e-12) discard;
        vec3 x = acesFilm(scotopic(L * uLocal) * uExposure);
        gl_FragColor = vec4(linearToSrgb(x) * uAlpha, 0.0); // (added to what's behind)
      }
    `,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(SHELL, 96, 48), material);
  mesh.renderOrder = ORDER;
  mesh.frustumCulled = false;
  mesh.visible = false;

  /**
   * As a globe's update (see earth.js): `earthDir`, `heightRadii`, `toEarth`, `sunDir`,
   * `sunE`, `local`, `alpha`; and `lit`, how much sunlight gets past Saturn and its
   * rings, and `strength`, how strong the jets are (see plumeStrength).
   */
  function update({ earthDir, heightRadii, toEarth, sunDir, sunE, local = 1, alpha = 1, lit = 1, strength = 1 }) {
    uniforms.uEarthDir.value.copy(earthDir);
    uniforms.uHeight.value = heightRadii;
    uniforms.uToEarth.value.copy(toEarth);
    uniforms.uSunDir.value.copy(sunDir);
    uniforms.uSunE.value = sunE;
    uniforms.uLocal.value = local;
    uniforms.uAlpha.value = alpha;
    uniforms.uLit.value = lit;
    uniforms.uStrength.value = strength;
  }

  return { mesh, update };
}
