// Saturn's and Uranus's rings close up: up above the planet, or just over its clouds, or
// flying in to it, or from its moons. (Saturn's, from further off, as a disc on the sky,
// are drawn with it in planets.js. Uranus's, dark and narrow, can't be seen from far off.)
//
// Like the globes (see earth.js), they're a shell round you, and each pixel works out
// where its line of sight meets the plane of Saturn's equator, where the rings lie, and
// how far out from Saturn's middle that is. Their profile (see rings.js) is averaged over
// however much of it the pixel spans, so the fine ripples don't shimmer: from far off,
// a whole ring to a pixel; close by, a few km. What's behind them shows through as much
// as the light does (e^−τ/μ), and they're lit as a layer of countless lumps of ice: from
// the Sun's side, by the light they send back; from the other, by what comes through.
// The planet hides them where it's in front of them, and its shadow falls across them, on
// its night side. Their own shadow on its clouds is in earth.js.

import * as THREE from "three";

import { RING_SYSTEMS, ringSums } from "../rings.js";

// In front of the giant planets' globes (915: see shellOrder in earth.js), behind a moon's
// globe (910) and the ground (900).
const SHELL = 912;
// Drawn after the Sun (6) and the planets and moons (5.2 to 6.2), so they dim what's behind
// them. (Whatever's in front of them is left out: the globe, and the moons, see uMoons.)
const ORDER = 6.5;
const ROW = 1024; // (the running sums, in rows of this many)
const MOONS = 8;

/**
 * Each ringed planet's profile ("Saturn", "Uranus"), as running sums (see ringSums), shared
 * by every shader that needs it: the rings, and the globes they cast their shadow on.
 */
export const RING_UNIFORMS = Object.fromEntries(
  Object.keys(RING_SYSTEMS).map((planet) => [
    planet,
    {
      uRingSums: { value: null },
      uRingFrom: { value: 0 },
      uRingStep: { value: 1 },
      uRingN: { value: 0 }, // (0 until the profile's in)
    },
  ])
);

/** Once a planet's profile is in (see ringProfile in rings.js): into a texture, for the shaders. */
export function setRingProfile(profile) {
  const u = RING_UNIFORMS[profile.planet];
  const sums = ringSums(profile);
  const n = sums.length / 4;
  const rows = Math.ceil(n / ROW);
  const data = new Float32Array(ROW * rows * 4);
  data.set(sums);
  const texture = new THREE.DataTexture(data, ROW, rows, THREE.RGBAFormat, THREE.FloatType);
  texture.needsUpdate = true;
  u.uRingSums.value = texture;
  u.uRingFrom.value = profile.fromKm;
  u.uRingStep.value = profile.stepKm;
  u.uRingN.value = n - 1;
}

/** Looking up the profile (see ringSums): what a stretch of the rings lets through, and what's there. */
export const RING_LOOKUP = /* glsl */ `
  uniform sampler2D uRingSums;
  uniform float uRingFrom;
  uniform float uRingStep;
  uniform float uRingN;
  vec4 ringSumAt(float i) {
    int k = int(i + 0.5);
    return texelFetch(uRingSums, ivec2(k % ${ROW}, k / ${ROW}), 0);
  }
  // The running sums at u steps out (straight between steps, and on past the ends, clear).
  vec4 ringSum(float u) {
    if (u <= 0.0) return vec4(0.0);
    if (u >= uRingN) return ringSumAt(uRingN);
    float i = floor(u);
    return mix(ringSumAt(i), ringSumAt(i + 1.0), u - i);
  }
  // The rings from r0 to r1 km out from the planet's middle, on average (over a step at least):
  // how much light gets straight through (e^-tau), and the colour of what's there (\`look\`).
  float ringsOver(float r0, float r1, out vec3 look) {
    look = vec3(0.0);
    if (uRingN < 1.0) return 1.0;
    float mid = 0.5 * (r0 + r1);
    float w = max((r1 - r0) / uRingStep, 1.0);
    float u = (mid - uRingFrom) / uRingStep;
    vec4 c = ringSum(u + 0.5 * w) - ringSum(u - 0.5 * w); // (x: how much of the light it stops)
    look = c.yzw / max(c.x, 1e-4);
    return clamp(1.0 - c.x / w, 0.0, 1.0);
  }
`;

/**
 * The rings, for a ringed giant (`planet`: "Saturn", "Uranus"), with its squashed globe's
 * shape: `equatorKm`, and `squash` (its polar radius over its equator's).
 */
export function createRings(shared, glsl, { planet, equatorKm, squash }) {
  const { inner, outer } = RING_SYSTEMS[planet];
  const uniforms = {
    ...shared,
    ...RING_UNIFORMS[planet],
    uEarthDir: { value: new THREE.Vector3(0, -1, 0) }, // from you to its centre
    uHeight: { value: 1 }, // how far out you are, less 1, in its equator's radii
    uToEarth: { value: new THREE.Matrix3() }, // world frame → its own axes (z up its pole)
    uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uSunE: { value: 0 },
    uLocal: { value: 1 },
    uAlpha: { value: 1 },
    uMoons: { value: Array.from({ length: MOONS }, () => new THREE.Vector4()) },
  };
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
      ${glsl.SKY_LOOKUP}
      ${glsl.SEEING}
      ${glsl.LINE_OF_SIGHT}
      ${RING_LOOKUP}
      uniform vec3 uEarthDir;
      uniform float uHeight;
      uniform mat3 uToEarth;
      uniform vec3 uSunDir;
      uniform float uSunE;
      uniform float uLocal;
      uniform float uAlpha;
      uniform float uExtK;
      uniform vec4 uMoons[${MOONS}];
      const float PI = 3.14159265359;
      const float R = ${equatorKm.toFixed(1)};
      const float SQUASH = ${squash.toFixed(6)};

      // Where a line from o, along v (both in its radii, its own axes), first meets the
      // squashed globe: how far along, or -1 if it misses. (Stretched along the pole into
      // a ball.)
      float toGlobe(vec3 o, vec3 v) {
        vec3 os = vec3(o.xy, o.z / SQUASH);
        vec3 vs = vec3(v.xy, v.z / SQUASH);
        float a = dot(vs, vs);
        float b = dot(os, vs) / a;
        float c = (dot(os, os) - 1.0) / a;
        float disc = b * b - c;
        if (disc <= 0.0) return -1.0;
        return -b - sqrt(disc);
      }

      void main() {
        vec3 d = lineOfSight();
        vec3 o = uToEarth * (-uEarthDir * (1.0 + uHeight)); // you, from its middle
        vec3 v = uToEarth * d;
        // Where the line of sight meets the plane of the rings, and how far out that is.
        float t = abs(v.z) > 1e-7 ? -o.z / v.z : -1.0;
        vec3 q = o + v * t;
        float r = length(q.xy) * R;
        // (How much of the rings this pixel spans: worked out before anything's left out,
        // for its neighbours. Across the line where the plane meets the sky it's huge.)
        float span = min(fwidth(r), 20000.0);
        if (t <= 0.0 || r + span < ${(inner - 2000).toFixed(1)} || r - span > ${(outer + 500).toFixed(1)}) discard;
        // Hidden behind the globe, or a moon?
        float g = toGlobe(o, v);
        if (g > 0.0 && g < t) discard;
        for (int i = 0; i < ${MOONS}; i++) {
          vec4 m = uMoons[i];
          if (m.w <= 0.0) continue;
          vec3 w = uToEarth * m.xyz - o;
          float along = dot(w, v);
          if (along > 0.0 && along < t && dot(w, w) - along * along < m.w * m.w) discard;
        }
        vec3 look;
        float clear = ringsOver(r - 0.5 * span, r + 0.5 * span, look);
        if (clear > 0.999) discard;
        float tau = -log(max(clear, 1e-4));

        // Lit by the Sun: mu, mu0 how high you and the Sun are over the rings (as sines).
        vec3 s = uToEarth * uSunDir;
        float mu = max(abs(v.z), 1e-4);
        float mu0 = abs(s.z);
        float alpha = 1.0 - exp(-tau / mu);
        // The angle at the rings between the Sun and you: lumps of ice send most light back
        // the way it came (as a Lambert sphere does), and their dust a little on forwards.
        float phase = acos(clamp(dot(s, -v), -1.0, 1.0));
        float back = (sin(phase) + (PI - phase) * cos(phase)) / PI;
        float forwards = 0.05 * 0.64 / pow(1.36 + 1.2 * cos(phase), 1.5);
        float shine = back + forwards;
        // How much they send your way, as a share of what a white surface would (I/F), in
        // a layer of them tau thick: seen from the Sun's side, or through them from the other.
        float i;
        if (mu0 < 1e-4) i = 0.0;
        else if (s.z * o.z > 0.0) i = mu0 / (mu + mu0) * (1.0 - exp(-tau * (1.0 / mu + 1.0 / mu0)));
        else if (abs(mu - mu0) < 1e-3) i = tau / mu0 * exp(-tau / mu0);
        else i = mu0 / (mu - mu0) * (exp(-tau / mu) - exp(-tau / mu0));
        // The planet's shadow: does the way to the Sun from here pass through it? (Its edge
        // blurred by the Sun's width, a few tens of km out here.)
        vec3 qs = vec3(q.xy, 0.0);
        vec3 ss = vec3(s.xy, s.z / SQUASH);
        float b = dot(qs, ss) / dot(ss, ss);
        float miss = length(qs - ss * b);
        float lit = b < 0.0 ? smoothstep(0.9995, 1.0005, miss) : 1.0;
        vec3 L = 2.0 * look * shine * i * lit * uSunE / PI;
        // Seen through the air over the clouds, close above them: dimmer low down.
        float alt = degrees(asin(clamp(d.y, -1.0, 1.0)));
        float through = pow(10.0, -0.4 * uExtK * airmass(alt));
        // (With the sky in front of them, as the planets' discs have it: see planets.js.)
        vec3 x = display(L * through * uLocal + skyAt(d)).rgb;
        float a = alpha * uAlpha;
        gl_FragColor = vec4(x * a, a);
      }
    `,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  material.extensions = { derivatives: true };
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(SHELL, 96, 48), material);
  mesh.renderOrder = ORDER;
  mesh.frustumCulled = false;
  mesh.visible = false;

  /**
   * As a globe's update (see earth.js): `earthDir`, `heightRadii`, `toEarth`, `sunDir`,
   * `sunE`, `local`, `alpha`; and `moons`, what's in front of them: each { pos (from its
   * middle, world frame), radius }, both in its equator's radii.
   */
  function update({ earthDir, heightRadii, toEarth, sunDir, sunE, local = 1, alpha = 1, moons = [] }) {
    uniforms.uEarthDir.value.copy(earthDir);
    uniforms.uHeight.value = heightRadii;
    uniforms.uToEarth.value.copy(toEarth);
    uniforms.uSunDir.value.copy(sunDir);
    uniforms.uSunE.value = sunE;
    uniforms.uLocal.value = local;
    uniforms.uAlpha.value = alpha;
    // (The biggest, if there are more than it has room for: they're the likeliest to hide them.)
    const biggest = moons.length > MOONS ? [...moons].sort((a, b) => b.radius - a.radius) : moons;
    for (let i = 0; i < MOONS; i++) {
      const m = biggest[i];
      uniforms.uMoons.value[i].set(m?.pos.x ?? 0, m?.pos.y ?? 0, m?.pos.z ?? 0, m?.radius ?? 0);
    }
  }

  return { mesh, update };
}
